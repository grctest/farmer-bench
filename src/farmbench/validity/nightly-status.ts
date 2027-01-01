/** Projects the persisted nightly artifact and its committed baseline pin. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  compareNightlyBaseline,
  type NightlyArtifact,
} from './nightly-harness.ts';

/** Persisted nightly gate artifact written by the release nightly step. */
export const NIGHTLY_REPORT_ARTIFACT_PATH = 'dist/nightly-report.json';

/** Committed drift pin the release nightly must reproduce. */
export const NIGHTLY_BASELINE_PIN_PATH = 'docs/reference/nightly-baseline.json';

/** Committed baseline pin shape read back for orientation. */
export interface NightlyBaselineView {
  readonly pin: string;
  readonly present: boolean;
  readonly matched: boolean | null;
  readonly expectedReportHash: string | null;
  readonly expectedSeedSetHash: string | null;
  readonly examples: number | null;
  readonly driverSampleCount: number | null;
  readonly horizonsSampled: readonly number[];
}

/** Read-only nightly gate summary an agent can orient against. */
export interface NightlyStatusSummary {
  readonly artifact: string;
  readonly available: boolean;
  readonly source: string;
  readonly masterSeed: string | null;
  readonly blocked: boolean | null;
  readonly belowMinimums: boolean | null;
  readonly examples: number | null;
  readonly driverSampleCount: number | null;
  readonly driverSampleCountActual: number | null;
  readonly driversSampled: readonly string[];
  readonly horizonsSampled: readonly number[];
  readonly yearDriversIncluded: boolean | null;
  readonly reportHash: string | null;
  readonly seedSetHash: string | null;
  readonly baseline: NightlyBaselineView;
  readonly rerunCommand: string;
}

/** Reads a JSON file, returning undefined when it is absent or unparsable. */
function readJson(path: string): unknown {
  try {
    return JSON.parse(readFileSync(path, 'utf8')) as unknown;
  } catch {
    return undefined;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function stringOrNull(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function numberOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function stringArray(value: unknown): readonly string[] {
  return Array.isArray(value)
    ? value.filter((entry): entry is string => typeof entry === 'string')
    : [];
}

function numberArray(value: unknown): readonly number[] {
  return Array.isArray(value)
    ? value.filter((entry): entry is number => typeof entry === 'number')
    : [];
}

// @lat: [[validity#Validity#Nightly harness]]
/**
 * Publishes the nightly gate's observed scope, verdict and committed-baseline
 * match so the agent can see whether a release is blocked by the nightly gate
 * instead of only seeing the gate id. Absent artifacts report `available:
 * false` rather than inventing a pass.
 */
export function nightlyStatusSummary(
  options: { readonly cwd?: string } = {},
): NightlyStatusSummary {
  const cwd = options.cwd ?? process.cwd();
  const artifactPath = join(cwd, NIGHTLY_REPORT_ARTIFACT_PATH);
  const baselinePath = join(cwd, NIGHTLY_BASELINE_PIN_PATH);
  const rawArtifact = readJson(artifactPath);
  const rawPin = readJson(baselinePath);
  const artifact = isRecord(rawArtifact)
    ? rawArtifact
    : (undefined as Record<string, unknown> | undefined);
  const embedded =
    isRecord(rawArtifact) && isRecord(rawArtifact['artifact'])
      ? (rawArtifact['artifact'] as Record<string, unknown>)
      : undefined;
  const report = isRecord(embedded?.['report'])
    ? (embedded['report'] as Record<string, unknown>)
    : isRecord(artifact?.['report'])
      ? (artifact['report'] as Record<string, unknown>)
      : undefined;
  const reportHash = stringOrNull(artifact?.['reportHash']);
  const seedSetHash =
    stringOrNull(artifact?.['seedSetHash']) ??
    stringOrNull(report?.['seedSetHash']);
  const driverSamples = Array.isArray(report?.['driverSamples'])
    ? (report['driverSamples'] as readonly unknown[])
    : [];
  const pinView: NightlyBaselineView = {
    pin: NIGHTLY_BASELINE_PIN_PATH,
    present: isRecord(rawPin),
    matched: null,
    expectedReportHash: isRecord(rawPin)
      ? stringOrNull(rawPin['reportHash'])
      : null,
    expectedSeedSetHash: isRecord(rawPin)
      ? (stringOrNull(rawPin['seedSetHash']) ??
        (isRecord(rawPin['report'])
          ? stringOrNull(
              (rawPin['report'] as Record<string, unknown>)['seedSetHash'],
            )
          : null))
      : null,
    examples: isRecord(rawPin) ? numberOrNull(rawPin['examples']) : null,
    driverSampleCount: isRecord(rawPin)
      ? numberOrNull(rawPin['driverSamples'])
      : null,
    horizonsSampled: isRecord(rawPin)
      ? numberArray(rawPin['horizonsSampled'])
      : [],
  };
  if (report === undefined || reportHash === null || seedSetHash === null) {
    return {
      artifact: NIGHTLY_REPORT_ARTIFACT_PATH,
      available: false,
      source:
        'no persisted nightly artifact; run `bun run validity:gates -- --nightly`',
      masterSeed: null,
      blocked: null,
      belowMinimums: null,
      examples: null,
      driverSampleCount: null,
      driverSampleCountActual: null,
      driversSampled: [],
      horizonsSampled: [],
      yearDriversIncluded: null,
      reportHash: null,
      seedSetHash: null,
      baseline: pinView,
      rerunCommand:
        'bun run validity:gates -- --nightly --check docs/reference/nightly-baseline.json',
    };
  }
  const asArtifact = embedded as unknown as NightlyArtifact | undefined;
  const matched =
    asArtifact === undefined || !isRecord(rawPin)
      ? null
      : compareNightlyBaseline(asArtifact, rawPin).matched;
  return {
    artifact: NIGHTLY_REPORT_ARTIFACT_PATH,
    available: true,
    source: NIGHTLY_REPORT_ARTIFACT_PATH,
    masterSeed: stringOrNull(
      embedded?.['masterSeed'] ?? artifact?.['masterSeed'],
    ),
    blocked:
      typeof artifact?.['blocked'] === 'boolean' ? artifact['blocked'] : null,
    belowMinimums:
      typeof artifact?.['belowMinimums'] === 'boolean'
        ? artifact['belowMinimums']
        : typeof report['belowMinimums'] === 'boolean'
          ? report['belowMinimums']
          : null,
    examples:
      numberOrNull(artifact?.['examples']) ?? numberOrNull(report['examples']),
    driverSampleCount: numberOrNull(artifact?.['driverSampleCount']),
    driverSampleCountActual: driverSamples.length,
    driversSampled: stringArray(
      artifact?.['driversSampled'] ?? report['driversSampled'],
    ),
    horizonsSampled: numberArray(
      artifact?.['horizonsSampled'] ?? report['horizonsSampled'],
    ),
    yearDriversIncluded:
      typeof artifact?.['yearDriversIncluded'] === 'boolean'
        ? artifact['yearDriversIncluded']
        : null,
    reportHash,
    seedSetHash,
    baseline: { ...pinView, matched },
    rerunCommand:
      'bun run validity:gates -- --nightly --master-seed nightly --check docs/reference/nightly-baseline.json',
  };
}
