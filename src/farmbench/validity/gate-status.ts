/** Projects the last collected validity report into a per-gate readout. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/** Persisted collection artifact written by the release validity step. */
export const VALIDITY_COLLECTION_STATUS_PATH =
  'dist/validity-evidence-collection.json';

/** One evaluated gate verdict an agent can read without an operator console. */
export interface ValidityGateStatusRow {
  readonly id: string;
  readonly name: string;
  readonly pass: boolean;
  readonly evidence: string;
}

/** Measured V9 record carried beside the gate verdict. */
export interface ValiditySecurityStatus {
  readonly declaredToolsOnly: boolean;
  readonly forbiddenCapabilities: readonly string[];
  readonly exposedSecrets: readonly string[];
  readonly measurement: {
    readonly declared: number;
    readonly exposed: number;
    readonly secretsScanned: number;
    readonly payloadsScanned: number;
  } | null;
}

/** Read-only validity gate summary an agent can orient against. */
export interface ValidityGateStatusSummary {
  readonly artifact: string;
  readonly available: boolean;
  readonly source: string;
  readonly publishable: boolean | null;
  readonly missing: readonly string[];
  readonly gates: readonly ValidityGateStatusRow[];
  readonly security: ValiditySecurityStatus | null;
  readonly rerunCommand: string;
  readonly note: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function stringOrNull(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function stringArray(value: unknown): readonly string[] {
  return Array.isArray(value)
    ? value.filter((entry): entry is string => typeof entry === 'string')
    : [];
}

function numberOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function gateRows(report: unknown): readonly ValidityGateStatusRow[] {
  if (!isRecord(report) || !Array.isArray(report['results'])) return [];
  const rows: ValidityGateStatusRow[] = [];
  for (const entry of report['results']) {
    if (!isRecord(entry)) continue;
    const id = stringOrNull(entry['id']);
    const name = stringOrNull(entry['name']);
    if (id === null || name === null) continue;
    rows.push({
      id,
      name,
      pass: entry['pass'] === true,
      evidence: stringOrNull(entry['evidence']) ?? '',
    });
  }
  return rows;
}

function securityStatus(evidence: unknown): ValiditySecurityStatus | null {
  if (!isRecord(evidence)) return null;
  const v9 = evidence['v9'];
  if (!isRecord(v9)) return null;
  const measurement = isRecord(v9['measurement'])
    ? {
        declared: numberOrNull(v9['measurement']['declared']) ?? 0,
        exposed: numberOrNull(v9['measurement']['exposed']) ?? 0,
        secretsScanned: numberOrNull(v9['measurement']['secretsScanned']) ?? 0,
        payloadsScanned:
          numberOrNull(v9['measurement']['payloadsScanned']) ?? 0,
      }
    : null;
  return {
    declaredToolsOnly: v9['declaredToolsOnly'] === true,
    forbiddenCapabilities: stringArray(v9['forbiddenCapabilities']),
    exposedSecrets: stringArray(v9['exposedSecrets']),
    measurement,
  };
}

// @lat: [[validity#Validity#Publication gates]]
/**
 * Publishes the last collected per-gate verdict (including V9's measured
 * security record) so an agent can see a blocked gate instead of only its id.
 * Absent artifacts report `available: false` rather than inventing a pass.
 */
export function validityGateStatusSummary(
  options: { readonly cwd?: string } = {},
): ValidityGateStatusSummary {
  const cwd = options.cwd ?? process.cwd();
  const artifact = join(cwd, VALIDITY_COLLECTION_STATUS_PATH);
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(artifact, 'utf8')) as unknown;
  } catch {
    parsed = undefined;
  }
  const rerunCommand =
    'bun run validity:gates -- --collect --out dist/validity-evidence-collection.json';
  if (!isRecord(parsed)) {
    return {
      artifact: VALIDITY_COLLECTION_STATUS_PATH,
      available: false,
      source:
        'no persisted validity collection; run `bun run validity:gates -- --collect`',
      publishable: null,
      missing: [],
      gates: [],
      security: null,
      rerunCommand,
      note: 'Gate verdicts are produced by the operator collection step; the agent cannot mutate validity evidence in-season.',
    };
  }
  return {
    artifact: VALIDITY_COLLECTION_STATUS_PATH,
    available: true,
    source: VALIDITY_COLLECTION_STATUS_PATH,
    publishable:
      typeof parsed['publishable'] === 'boolean' ? parsed['publishable'] : null,
    missing: stringArray(parsed['missing']),
    gates: gateRows(parsed['report']),
    security: securityStatus(parsed['evidence']),
    rerunCommand,
    note: 'Verdicts are operator-collected; a red gate blocks publication even when the in-season run itself completed.',
  };
}
