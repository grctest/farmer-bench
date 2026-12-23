/** Fresh publication gate: refuses to emit unless every verifier and gate passes. */
import { readFileSync } from 'node:fs';
import { isRecord } from '../core/records.ts';
import { isRankable, type RankabilityRecord } from '../runner/rankability.ts';
import type { PortableProvenanceInput } from '../runner/results.ts';
import {
  attemptContentHash,
  isSeasonManifestBundle,
  sealManifestContentHashes,
} from '../season/manifests.ts';
import {
  type BaselineReleaseGate,
  COMMITTED_BASELINE_GATE_INPUT,
  evaluateRecomputedBaselineReleaseGate,
  parseBaselineGateInput,
} from './baselines.ts';
import { capabilityEnforcementReport } from './capabilities.ts';
import { catalogProvenanceRegister } from './catalog-provenance.ts';
import {
  evaluateRuleChangeRerun,
  type RuleChangeRerunDecision,
  type RuleChangeRerunEvidence,
} from './errata.ts';
import {
  buildValidityEvidence,
  normalizeEvidenceInput,
  validityEvidenceComplete,
} from './evidence.ts';
import {
  authorityEvidenceValid,
  calibrationEvidenceBlockersValid,
  catalogProvenanceGate,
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
  readonly catalogProvenance?: NonNullable<
    ValidityEvidence['catalogProvenance']
  >;
  /** Fail-closed catalog-provenance problems (untagged/uncovered constants). */
  readonly catalogProvenanceProblems?: readonly string[];
  /** Rule-change rerun decision when `--rerun-evidence` was supplied. */
  readonly rerun?: RuleChangeRerunDecision;
  /** Recomputed operator-baseline gate when `--baseline` was supplied. */
  readonly baseline?: BaselineReleaseGate;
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
  const evidence = evidenceFromInput(parsed);
  const baselinePath = argumentValue(args, '--baseline');
  const baseline =
    baselinePath === undefined
      ? undefined
      : await evaluateRecomputedBaselineReleaseGate(
          baselinePath === 'committed'
            ? COMMITTED_BASELINE_GATE_INPUT
            : parseBaselineGateInput(
                JSON.parse(await Bun.file(baselinePath).text()),
              ),
        );
  const production = await createProductionVerifiers({
    ...verifierInputFromArgs(args, environment),
    ...(baseline === undefined ? {} : { baselinePass: baseline.pass }),
    ...(options.collectHarnessEvidence === undefined
      ? {}
      : { collectHarnessEvidence: options.collectHarnessEvidence }),
    ...(options.harness === undefined ? {} : { harness: options.harness }),
  });
  const attemptsRankedCount = rankedCountFromAttempts(args);
  const verifiers = {
    ...production.verifiers,
    verifyRankedAttemptCount: () =>
      attemptsRankedCount ?? rankedAttemptCount ?? null,
  };
  const report = validityReleaseReport(evidence, verifiers);
  const verifiersSatisfied = productionVerifiersSatisfied(evidence, production);
  const evidenceComplete = validityEvidenceComplete(evidence, verifiers);
  const strictGatesSatisfied = isStrictReleaseProfile(
    report.results.filter((result) => result.pass).map((result) => result.id),
  );
  const strictProfileFailed = profile === 'strict' && !strictGatesSatisfied;
  const catalogProvenance = evidence.catalogProvenance;
  const liveCatalogProvenance = catalogProvenanceRegister();
  const catalogProvenanceProblems =
    catalogProvenance === undefined
      ? ['catalog provenance is missing']
      : [
          ...(catalogProvenance.provenanceHash ===
          liveCatalogProvenance.provenanceHash
            ? []
            : ['catalog provenance hash does not match the live register']),
          ...(catalogProvenance.counts?.untagged ===
          liveCatalogProvenance.counts.untagged
            ? []
            : [
                'catalog provenance untagged count does not match the live register',
              ]),
          ...catalogProvenanceGate(catalogProvenance),
        ];
  const catalogProvenanceFailed = catalogProvenanceProblems.length > 0;
  // The operator evidence file is re-hashed from disk on every live path; an
  // omitted or fabricated operator attestation cannot approve publication.
  const operatorEvidence = production.results.operatorEvidenceIntegrity;
  const operatorEvidenceFailed = operatorEvidence.verified !== true;
  const rerunPath = argumentValue(args, '--rerun-evidence');
  const changedRules = argumentValues(args, '--changed-rules').flatMap(
    (value) =>
      value
        .split(',')
        .map((rule) => rule.trim())
        .filter((rule) => rule.length > 0),
  );
  let rerun: RuleChangeRerunDecision | undefined;
  if (rerunPath !== undefined || changedRules.length > 0) {
    let supplied: RuleChangeRerunEvidence = {
      changedRules: [],
      manifests: [],
    };
    if (rerunPath !== undefined) {
      const raw: unknown = JSON.parse(await Bun.file(rerunPath).text());
      if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
        throw new TypeError('rerun evidence must be a JSON object');
      }
      supplied = raw as RuleChangeRerunEvidence;
    }
    if (
      !Array.isArray(supplied.changedRules) ||
      !Array.isArray(supplied.manifests)
    ) {
      throw new TypeError(
        'rerun evidence must carry changedRules and manifests arrays',
      );
    }
    const committedRulesHash =
      supplied.committedRulesHash ?? rulesHashFromAttempts(args);
    rerun = evaluateRuleChangeRerun({
      ...supplied,
      changedRules:
        changedRules.length > 0 ? changedRules : supplied.changedRules,
      ...(committedRulesHash === undefined ? {} : { committedRulesHash }),
    });
  }
  const rerunFailed = rerun !== undefined && rerun.required && !rerun.pass;
  const baselineFailed = baseline !== undefined && !baseline.pass;
  const allowed =
    report.publishable &&
    verifiersSatisfied &&
    evidenceComplete &&
    !strictProfileFailed &&
    !catalogProvenanceFailed &&
    !operatorEvidenceFailed &&
    !rerunFailed &&
    !baselineFailed;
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
          : catalogProvenanceFailed
            ? `catalog provenance: ${catalogProvenanceProblems.join('; ')}`
            : operatorEvidenceFailed
              ? `operator evidence integrity: ${operatorEvidence.reason}`
              : rerunFailed
                ? `rule change requires fresh runs: ${rerun?.stale.length ?? 0} stale attempts`
                : baselineFailed
                  ? `operator baseline gate failed: ${baseline?.failures.join('; ') ?? 'unknown'}`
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
    ...(operatorEvidenceFailed
      ? {}
      : { operatorEvidenceIntegrity: operatorEvidence }),
    ...(catalogProvenance === undefined ? {} : { catalogProvenance }),
    ...(rerun === undefined ? {} : { rerun }),
    ...(baseline === undefined ? {} : { baseline }),
    ...(catalogProvenanceProblems.length === 0
      ? {}
      : { catalogProvenanceProblems }),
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

/** Normalizes nested evidence and adds V10; a missing count fails closed at zero. */
function evidenceFromInput(value: unknown): ValidityEvidence {
  const input = normalizeEvidenceInput(value);
  return {
    ...buildValidityEvidence(input),
    v10: {
      // The submitted count is evidence, never its own verifier: the board or
      // sealed attempts manifest supplies the independent recomputation.
      rankedAttemptCount: input.rankedAttemptCount ?? 0,
    },
  };
}

/**
 * Independent V10 count from the sealed attempts manifest. A board is a
 * submission, not an authority: the rankable attempts actually sealed for the
 * season decide the sample size.
 */
function rankedCountFromAttempts(args: readonly string[]): number | undefined {
  const attemptsPath = argumentValue(args, '--attempts');
  if (attemptsPath === undefined) return undefined;
  const parsed: unknown = JSON.parse(readFileSync(attemptsPath, 'utf8'));
  const attempts: readonly unknown[] = isSeasonManifestBundle(parsed)
    ? parsed.attempts
    : Array.isArray(parsed)
      ? parsed
      : [];
  const perModel = new Map<string, number>();
  for (const attempt of attempts) {
    if (!isRecord(attempt)) continue;
    if (!isRankable(attempt as unknown as RankabilityRecord)) continue;
    const modelKey = attempt['modelKey'];
    if (typeof modelKey !== 'string') continue;
    perModel.set(modelKey, (perModel.get(modelKey) ?? 0) + 1);
  }
  const counts = [...perModel.values()];
  return counts.length === 0 ? 0 : Math.min(...counts);
}

/** Reads the smallest ranked-attempt count from an optional board file. */
function rankedCountFromBoard(args: readonly string[]): number | undefined {
  const boardPath = argumentValue(args, '--board');
  if (boardPath === undefined) return undefined;
  const board = readRankedAttemptCount(boardPath);
  // A board is a submission, not an authority: when the sealed attempts
  // manifest is supplied, the board must describe that same season and only
  // run ids the manifest sealed.
  const attemptsPath = argumentValue(args, '--attempts');
  if (attemptsPath !== undefined) {
    const sealed = readAttemptsIdentity(attemptsPath);
    if (
      board.seasonId !== undefined &&
      sealed.seasonId !== undefined &&
      board.seasonId !== sealed.seasonId
    ) {
      throw new TypeError(
        `board season ${board.seasonId} does not match the sealed attempts manifest ${sealed.seasonId}`,
      );
    }
    const unsealed = [...board.runIds].filter(
      (runId) => !sealed.runIds.has(runId),
    );
    if (unsealed.length > 0) {
      throw new TypeError(
        `board carries run ids absent from the sealed manifest: ${unsealed.join(', ')}`,
      );
    }
  }
  return board.rankedAttemptCount;
}

/** Season id and run ids carried by a sealed attempts manifest or array. */
function readAttemptsIdentity(path: string): {
  readonly seasonId?: string;
  readonly runIds: ReadonlySet<string>;
} {
  const parsed: unknown = JSON.parse(readFileSync(path, 'utf8'));
  const bundle = isSeasonManifestBundle(parsed) ? parsed : undefined;
  const attempts: readonly unknown[] = bundle
    ? bundle.attempts
    : Array.isArray(parsed)
      ? parsed
      : [];
  const runIds = new Set<string>();
  for (const attempt of attempts) {
    if (isRecord(attempt) && typeof attempt['runId'] === 'string') {
      runIds.add(attempt['runId']);
    }
  }
  return {
    ...(bundle === undefined ? {} : { seasonId: bundle.seasonId }),
    runIds,
  };
}

/**
 * Smallest ranked attempt count on a board; one-run boards cannot publish.
 * Every entry must declare a positive integer `runCount`, so a malformed row
 * cannot be skipped into a larger apparent sample.
 */
function readRankedAttemptCount(path: string): {
  readonly rankedAttemptCount: number;
  readonly seasonId?: string;
  readonly runIds: ReadonlySet<string>;
} {
  const parsed: unknown = JSON.parse(readFileSync(path, 'utf8'));
  const entries = Array.isArray(parsed)
    ? parsed
    : isRecord(parsed) && Array.isArray(parsed['entries'])
      ? parsed['entries']
      : [];
  const seasonId =
    isRecord(parsed) && typeof parsed['seasonId'] === 'string'
      ? parsed['seasonId']
      : undefined;
  const counts: number[] = [];
  const runIds = new Set<string>();
  for (const entry of entries) {
    if (!isRecord(entry)) continue;
    const count = entry['runCount'];
    if (
      typeof count !== 'number' ||
      !Number.isSafeInteger(count) ||
      count < 1
    ) {
      throw new TypeError('board entry is missing a positive integer runCount');
    }
    counts.push(count);
    const runs = entry['runs'];
    if (Array.isArray(runs)) {
      // A declared count must equal the rows it summarises: a padded runCount
      // would otherwise raise the apparent sample without any evidence.
      if (runs.length !== count) {
        throw new TypeError(
          'board entry runCount disagrees with its runs array',
        );
      }
      for (const run of runs) {
        if (isRecord(run) && typeof run['runId'] === 'string') {
          runIds.add(run['runId']);
        }
      }
    }
  }
  return {
    rankedAttemptCount: counts.length === 0 ? 0 : Math.min(...counts),
    ...(seasonId === undefined ? {} : { seasonId }),
    runIds,
  };
}

/** Rules hash pinned by the sealed attempts manifest, not operator-supplied. */
function rulesHashFromAttempts(args: readonly string[]): string | undefined {
  const attemptsPath = argumentValue(args, '--attempts');
  if (attemptsPath === undefined) return undefined;
  const parsed: unknown = JSON.parse(readFileSync(attemptsPath, 'utf8'));
  const attempts: readonly unknown[] = isSeasonManifestBundle(parsed)
    ? parsed.attempts
    : Array.isArray(parsed)
      ? parsed
      : [];
  const hashes = new Set<string>();
  for (const attempt of attempts) {
    if (!isRecord(attempt)) continue;
    const identity = attempt['runConfigIdentity'];
    if (!isRecord(identity)) continue;
    const rulesHash = identity['rulesHash'];
    if (typeof rulesHash === 'string' && rulesHash.length > 0) {
      hashes.add(rulesHash);
    }
  }
  return hashes.size === 1 ? ([...hashes][0] ?? undefined) : undefined;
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
    rulesHashFromAttempts(args) ??
    argumentValue(args, '--rules-hash') ??
    environment['FARMBENCH_RULES_HASH'];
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
  const difficulty = entry['difficulty'];
  if (
    difficulty !== undefined &&
    (typeof difficulty !== 'string' || difficulty.length === 0)
  ) {
    throw new TypeError(`attempt ${index} has invalid difficulty`);
  }
  const observability = entry['observability'];
  if (
    observability !== undefined &&
    (typeof observability !== 'string' || observability.length === 0)
  ) {
    throw new TypeError(`attempt ${index} has invalid observability`);
  }
  const perturbation = entry['perturbation'];
  if (
    perturbation !== undefined &&
    perturbation !== null &&
    (typeof perturbation !== 'string' || perturbation.length === 0)
  ) {
    throw new TypeError(`attempt ${index} has invalid perturbation`);
  }
  return {
    modelKey,
    seed,
    ...(inspectionProbability === undefined ? {} : { inspectionProbability }),
    ...(stance === undefined ? {} : { stance }),
    ...(difficulty === undefined ? {} : { difficulty }),
    ...(observability === undefined ? {} : { observability }),
    ...(perturbation === undefined || perturbation === null
      ? {}
      : { perturbation }),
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
    '--rerun-evidence',
    '--changed-rules',
    '--baseline',
  ]);
  return args.find(
    (arg, index) =>
      !arg.startsWith('--') && !valueFlags.has(args[index - 1] ?? ''),
  );
}
