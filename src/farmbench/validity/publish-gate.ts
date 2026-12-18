/** Fresh publication gate: refuses to emit unless every verifier and gate passes. */
import { readFileSync } from 'node:fs';
import { isRecord } from '../core/records.ts';
import type { PortableProvenanceInput } from '../runner/results.ts';
import {
  attemptContentHash,
  isSeasonManifestBundle,
  sealManifestContentHashes,
} from '../season/manifests.ts';
import { capabilityEnforcementReport } from './capabilities.ts';
import {
  buildValidityEvidence,
  normalizeEvidenceInput,
  validityEvidenceComplete,
} from './evidence.ts';
import {
  authorityEvidenceValid,
  calibrationEvidenceBlockersValid,
  type FairnessAttemptInput,
  isStrictReleaseProfile,
  operatorEvidenceIntegrityValid,
  portableSealsEvidenceValid,
  type ValidityEvidence,
  validityReleaseReport,
} from './gates.ts';
import {
  createProductionVerifiers,
  type ProductionHarnessCollectors,
  type ProductionVerifierInput,
  type ProductionVerifierResults,
  productionVerifiersSatisfied,
  verifyPortableSeal,
} from './production-verifiers.ts';

// @lat: [[provenance-integrity#Provenance and integrity#Cross-linking#Operator evidence content hash]]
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

/** Optional publication-gate overrides for release paths and lightweight tests. */
export interface PublicationGateOptions {
  /** Force harness collection on or off; defaults to the `--collect-harness` flag. */
  readonly collectHarnessEvidence?: boolean;
  /** Inject harness collectors instead of running the real expensive sweeps. */
  readonly harness?: ProductionHarnessCollectors;
}

/** Reads a fresh evidence file, verifies it, and decides publication. */
export async function evaluatePublicationGate(
  args: readonly string[],
  environment: NodeJS.ProcessEnv = process.env,
  profile: 'default' | 'strict' = 'default',
  options: PublicationGateOptions = {},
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
  const production = await createProductionVerifiers({
    ...verifierInputFromArgs(args, environment),
    ...(options.collectHarnessEvidence === undefined
      ? {}
      : { collectHarnessEvidence: options.collectHarnessEvidence }),
    ...(options.harness === undefined ? {} : { harness: options.harness }),
  });
  const verifiers = {
    ...production.verifiers,
    verifyRankedAttemptCount: () => rankedAttemptCount ?? null,
  };
  const report = validityReleaseReport(evidence, verifiers);
  const verifiersSatisfied = productionVerifiersSatisfied(evidence, production);
  const evidenceComplete = validityEvidenceComplete(evidence, verifiers);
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

/** Normalizes nested evidence and adds V10; missing counts fail closed at zero. */
function evidenceFromInput(
  value: unknown,
  rankedAttemptCount: number | undefined,
): ValidityEvidence {
  const input = normalizeEvidenceInput(value);
  return {
    ...buildValidityEvidence(input),
    v10: {
      rankedAttemptCount: input.rankedAttemptCount ?? rankedAttemptCount ?? 0,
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
  const attemptsPath = argumentValue(args, '--attempts');
  return {
    ...(seasonSeed === undefined || seasonSeed.length === 0
      ? {}
      : { seasonSeed }),
    ...(seasonSeedSalt === undefined ? {} : { seasonSeedSalt }),
    ...(rulesHash === undefined || rulesHash.length === 0 ? {} : { rulesHash }),
    archiveDirectories,
    secrets,
    publicPayloads,
    collectHarnessEvidence: args.includes('--collect-harness'),
    ...(attemptsPath === undefined
      ? {}
      : {
          attempts: fairnessAttemptsFromManifest(
            JSON.parse(readFileSync(attemptsPath, 'utf8')),
          ),
        }),
  };
}

/**
 * Maps a season manifest bundle (or a bare attempts array) onto the V1
 * fairness inputs. A malformed manifest, a stale attempt content hash or a
 * broken archive seal is rejected rather than silently trusted.
 */
export function fairnessAttemptsFromManifest(
  value: unknown,
): readonly FairnessAttemptInput[] {
  if (isSeasonManifestBundle(value)) {
    for (const attempt of value.attempts) {
      if (attempt.contentHash === undefined) continue;
      if (attemptContentHash(attempt) !== attempt.contentHash) {
        throw new TypeError(
          `attempts manifest content hash mismatch for ${attempt.runId}`,
        );
      }
    }
    if (
      value.archiveSeal !== undefined &&
      sealManifestContentHashes(value.attempts) !== value.archiveSeal
    ) {
      throw new TypeError('attempts manifest archive seal mismatch');
    }
    return value.attempts.map((attempt, index) =>
      fairnessAttemptFromEntry(attempt, index),
    );
  }
  const attempts = Array.isArray(value)
    ? value
    : isRecord(value) && Array.isArray(value['attempts'])
      ? value['attempts']
      : null;
  if (attempts === null) {
    throw new TypeError('attempts manifest must be an array or carry attempts');
  }
  return attempts.map((attempt, index) =>
    fairnessAttemptFromEntry(attempt, index),
  );
}

function fairnessAttemptFromEntry(
  entry: unknown,
  index: number,
): FairnessAttemptInput {
  if (!isRecord(entry)) {
    throw new TypeError(`attempt ${index} is not an object`);
  }
  const modelKey = entry['modelKey'];
  const seed = entry['seed'];
  if (typeof modelKey !== 'string' || modelKey.length === 0) {
    throw new TypeError(`attempt ${index} is missing modelKey`);
  }
  if (typeof seed !== 'string' || seed.length === 0) {
    throw new TypeError(`attempt ${index} is missing seed`);
  }
  const inspectionProbability = entry['inspectionProbability'];
  if (
    inspectionProbability !== undefined &&
    (typeof inspectionProbability !== 'number' ||
      !Number.isFinite(inspectionProbability))
  ) {
    throw new TypeError(`attempt ${index} has invalid inspectionProbability`);
  }
  const stance = entry['stance'];
  if (
    stance !== undefined &&
    (typeof stance !== 'string' || stance.length === 0)
  ) {
    throw new TypeError(`attempt ${index} has invalid stance`);
  }
  return {
    modelKey,
    seed,
    ...(inspectionProbability === undefined ? {} : { inspectionProbability }),
    ...(stance === undefined ? {} : { stance }),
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
    '--attempts',
    '--profile',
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
