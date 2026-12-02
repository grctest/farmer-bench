/** Fresh publication gate: refuses to emit unless every verifier and gate passes. */
import { readFileSync } from 'node:fs';
import type { PortableProvenanceInput } from '../runner/results.ts';
import { capabilityEnforcementReport } from './capabilities.ts';
import {
  buildValidityEvidence,
  normalizeEvidenceInput,
  validityEvidenceComplete,
} from './evidence.ts';
import {
  authorityEvidenceValid,
  calibrationEvidenceBlockersValid,
  isStrictReleaseProfile,
  operatorEvidenceIntegrityValid,
  portableSealsEvidenceValid,
  type ValidityEvidence,
  validityReleaseReport,
} from './gates.ts';
import {
  createProductionVerifiers,
  type ProductionVerifierInput,
  type ProductionVerifierResults,
  productionVerifiersSatisfied,
  verifyPortableSeal,
} from './production-verifiers.ts';

/** Structured publication decision returned by the validity/publish commands. */
export interface PublicationGateResult {
  readonly allowed: boolean;
  readonly reason: string;
  readonly report: ReturnType<typeof validityReleaseReport>;
  readonly verifierResults: ProductionVerifierResults;
  readonly evidenceComplete: boolean;
  readonly authority?: NonNullable<ValidityEvidence['authority']>;
  readonly portableSeals?: NonNullable<ValidityEvidence['portableSeals']>;
  readonly rankedAttemptCount?: number;
  readonly calibrationBlockers?: NonNullable<
    NonNullable<ValidityEvidence['v8']>['blockers']
  >;
  readonly operatorEvidenceIntegrity?: NonNullable<
    ValidityEvidence['operatorEvidenceIntegrity']
  >;
}

/** Reads a fresh evidence file, verifies it, and decides publication. */
// @lat: [[validity#Publication and validity]]
export async function evaluatePublicationGate(
  args: readonly string[],
  environment: NodeJS.ProcessEnv = process.env,
  profile: 'default' | 'strict' = 'default',
): Promise<PublicationGateResult> {
  const evidencePath =
    argumentValue(args, '--evidence') ?? positionalPath(args);
  if (evidencePath === undefined) {
    throw new TypeError('validity requires --evidence <path>');
  }
  const parsed: unknown = JSON.parse(await Bun.file(evidencePath).text());
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new TypeError('validity evidence must be a JSON object');
  }
  const rankedAttemptCount = rankedCountFromBoard(args);
  const evidence = evidenceFromInput(parsed, rankedAttemptCount);
  const production = await createProductionVerifiers(
    verifierInputFromArgs(args, environment),
  );
  const report = validityReleaseReport(evidence, production.verifiers);
  const verifiersSatisfied = productionVerifiersSatisfied(evidence, production);
  const evidenceComplete = validityEvidenceComplete(
    evidence,
    production.verifiers,
  );
  const strictGatesSatisfied = isStrictReleaseProfile(
    report.results.filter((result) => result.pass).map((result) => result.id),
  );
  const strictProfileFailed = profile === 'strict' && !strictGatesSatisfied;
  const allowed =
    report.publishable &&
    verifiersSatisfied &&
    evidenceComplete &&
    !strictProfileFailed;
  const reason = !report.publishable
    ? `gates failed: ${report.results
        .filter((result) => !result.pass)
        .map((result) => result.id)
        .join(',')}`
    : !verifiersSatisfied
      ? 'verifier results were null or mismatched'
      : !evidenceComplete
        ? 'validity evidence is incomplete'
        : strictProfileFailed
          ? 'strict profile requires all 13 gates present and passing'
          : 'all gates and verifiers passed';
  const authority =
    evidence.authority ?? capabilityEnforcementReport({}).authorityLiveness;
  const calibrationBlockers = evidence.v8?.blockers;
  const operatorEvidenceIntegrity = evidence.operatorEvidenceIntegrity;
  const declaredSeal = evidence.portableSeals?.declaredSeal;
  const portableSeals =
    declaredSeal === undefined || declaredSeal.length === 0
      ? evidence.portableSeals
      : verifyPortableSeal({
          declaredSeal,
          provenance: provenanceInputFrom(parsed),
        });
  return {
    allowed,
    reason,
    report,
    verifierResults: production.results,
    evidenceComplete,
    ...(authority !== undefined && authorityEvidenceValid(authority)
      ? { authority }
      : {}),
    ...(portableSeals !== undefined && portableSealsEvidenceValid(portableSeals)
      ? { portableSeals }
      : {}),
    ...(rankedAttemptCount === undefined ? {} : { rankedAttemptCount }),
    ...(calibrationBlockers === undefined ||
    !calibrationEvidenceBlockersValid(calibrationBlockers)
      ? {}
      : { calibrationBlockers }),
    ...(operatorEvidenceIntegrity === undefined ||
    !operatorEvidenceIntegrityValid(operatorEvidenceIntegrity)
      ? {}
      : { operatorEvidenceIntegrity }),
  };
}

function provenanceInputFrom(value: unknown): PortableProvenanceInput {
  const root = isRecord(value) ? value : {};
  const nested = isRecord(root['evidence']) ? root['evidence'] : root;
  const candidates = [
    root['portableProvenance'],
    nested['portableProvenance'],
    root['portableRecord'],
    nested['portableRecord'],
    root['record'],
    nested['record'],
    value,
  ];
  for (const candidate of candidates) {
    if (isRecord(candidate)) {
      return candidate as unknown as PortableProvenanceInput;
    }
  }
  return {} as unknown as PortableProvenanceInput;
}

/** Normalizes nested evidence and adds V10; a missing board fails closed with zero attempts. */
function evidenceFromInput(
  value: unknown,
  rankedAttemptCount: number | undefined,
): ValidityEvidence {
  const input = normalizeEvidenceInput(value);
  return {
    ...buildValidityEvidence(input),
    v10: {
      rankedAttemptCount: rankedAttemptCount ?? input.rankedAttemptCount ?? 0,
    },
  };
}

/** Reads the smallest ranked-attempt count from an optional board file. */
function rankedCountFromBoard(args: readonly string[]): number | undefined {
  const boardPath = argumentValue(args, '--board');
  return boardPath === undefined
    ? undefined
    : readRankedAttemptCount(boardPath);
}

/** Smallest ranked attempt count on a board; one-run boards cannot publish. */
function readRankedAttemptCount(path: string): number {
  const parsed: unknown = JSON.parse(readFileSync(path, 'utf8'));
  const entries = Array.isArray(parsed)
    ? parsed
    : isRecord(parsed) && Array.isArray(parsed['entries'])
      ? parsed['entries']
      : [];
  const counts = entries.flatMap((entry) => {
    if (!isRecord(entry)) return [];
    const count = entry['runCount'];
    return typeof count === 'number' && Number.isSafeInteger(count)
      ? [count]
      : [];
  });
  return counts.length === 0 ? 0 : Math.min(...counts);
}

/** Builds real verifier inputs from CLI flags and the operator environment. */
function verifierInputFromArgs(
  args: readonly string[],
  environment: NodeJS.ProcessEnv,
): ProductionVerifierInput {
  const archiveDirectories: Record<string, string> = {};
  for (const entry of argumentValues(args, '--archive-dir')) {
    const separator = entry.indexOf('=');
    if (separator > 0) {
      archiveDirectories[entry.slice(0, separator)] = entry.slice(
        separator + 1,
      );
    }
  }
  const seasonSeed =
    argumentValue(args, '--season-seed') ??
    environment['FARMBENCH_SEASON_SEED'];
  const seasonSeedSalt =
    argumentValue(args, '--season-seed-salt') ??
    environment['FARMBENCH_SEASON_SEED_SALT'];
  const rulesHash =
    argumentValue(args, '--rules-hash') ?? environment['FARMBENCH_RULES_HASH'];
  const secrets = argumentValues(args, '--secret');
  const publicPayloads = argumentValues(args, '--public-payload').map((raw) => {
    try {
      return JSON.parse(raw) as unknown;
    } catch {
      return raw;
    }
  });
  return {
    ...(seasonSeed === undefined || seasonSeed.length === 0
      ? {}
      : { seasonSeed }),
    ...(seasonSeedSalt === undefined ? {} : { seasonSeedSalt }),
    ...(rulesHash === undefined || rulesHash.length === 0 ? {} : { rulesHash }),
    archiveDirectories,
    secrets,
    publicPayloads,
  };
}

/** CLI argument value. */
function argumentValue(
  args: readonly string[],
  name: string,
): string | undefined {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
}

/** CLI argument values. */
function argumentValues(args: readonly string[], name: string): string[] {
  const values: string[] = [];
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === name && args[index + 1] !== undefined) {
      values.push(args[index + 1] as string);
      index += 1;
    }
  }
  return values;
}

/** First non-flag path argument that is not a value of another flag. */
function positionalPath(args: readonly string[]): string | undefined {
  const valueFlags = new Set([
    '--evidence',
    '--board',
    '--season-seed',
    '--season-seed-salt',
    '--rules-hash',
    '--archive-dir',
    '--secret',
    '--public-payload',
  ]);
  return args.find(
    (arg, index) =>
      !arg.startsWith('--') && !valueFlags.has(args[index - 1] ?? ''),
  );
}

/** Narrow unknown to a record. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
