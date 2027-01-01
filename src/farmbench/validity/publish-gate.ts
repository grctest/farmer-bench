/** Fresh publication gate: refuses to emit unless every verifier and gate passes. */
import { readFileSync } from 'node:fs';
import { loadCatalogBundle } from '../catalog/loader.ts';
import { isRecord } from '../core/records.ts';
import type { PortableProvenanceInput } from '../runner/results.ts';
import {
  attemptContentHash,
  isSeasonManifestBundle,
  sealManifestContentHashes,
} from '../season/manifests.ts';
import { ENGINE_VERSION } from '../version.ts';
import {
  type BaselineReleaseGate,
  COMMITTED_BASELINE_DAYS,
  COMMITTED_BASELINE_GATE_INPUT,
  evaluateRecomputedBaselineReleaseGate,
  parseBaselineGateInput,
} from './baselines.ts';
import {
  capabilityEnforcementReport,
  configuredSecretValues,
} from './capabilities.ts';
import { catalogProvenanceRegister } from './catalog-provenance.ts';
import {
  ERRATA_REGISTER,
  errataGateEvidence,
  evaluateRuleChangeRerun,
  type RuleChangeRerunDecision,
  type RuleChangeRerunEvidence,
} from './errata.ts';
import {
  buildValidityEvidence,
  missingEvidenceSections,
  normalizeEvidenceInput,
  validityEvidenceComplete,
} from './evidence.ts';
import {
  authorityEvidenceValid,
  baselineGateEvidenceValid,
  calibrationEvidenceBlockersValid,
  catalogProvenanceGate,
  type FairnessAttemptInput,
  operatorEvidenceIntegrityValid,
  type PerformanceGateEvidence,
  performanceEvidenceValid,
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
  rankedAttemptCountFromManifest,
  verifierWiringReport,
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
  /** Verifier hooks the decision did not have; empty when fully wired. */
  readonly missingVerifiers?: readonly string[];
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
  /** Performance-suite and committed-p95 baseline verdict carried by the evidence. */
  readonly performance?: PerformanceGateEvidence;
  /** Rule-change rerun decision when `--rerun-evidence` was supplied. */
  readonly rerun?: RuleChangeRerunDecision;
  /** Recomputed operator-baseline verdict; always present (fails closed without). */
  readonly baseline: BaselineReleaseGate;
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
  let evidence = evidenceFromInput(parsed, rankedAttemptCount);
  const baselinePath = argumentValue(args, '--baseline');
  const baseline =
    baselinePath === undefined
      ? persistedBaselineGate(evidence)
      : await evaluateRecomputedBaselineReleaseGate(
          baselinePath === 'committed'
            ? COMMITTED_BASELINE_GATE_INPUT
            : parseBaselineGateInput(
                JSON.parse(await Bun.file(baselinePath).text()),
              ),
        );
  const verifierInput = verifierInputFromArgs(args, environment);
  // V7 recomputes the sweep at the size the submitted evidence claims, so a
  // legitimate stricter sweep (seeds > 4) is verified instead of mismatching a
  // hardcoded four-seed recomputation. An explicit CLI override still wins.
  const dominanceSeeds = verifierInput.dominanceSeeds ?? evidence.v7?.seeds;
  const production = await createProductionVerifiers({
    ...verifierInput,
    // The evidence record being published is itself a public payload: the V9
    // secret scan must cover it as well as any supplied artifacts.
    publicPayloads: [evidence, ...(verifierInput.publicPayloads ?? [])],
    ...(dominanceSeeds === undefined ? {} : { dominanceSeeds }),
    ...(baseline === undefined ? {} : { baselinePass: baseline.pass }),
    ...(options.collectHarnessEvidence === undefined
      ? {}
      : { collectHarnessEvidence: options.collectHarnessEvidence }),
    ...(options.harness === undefined ? {} : { harness: options.harness }),
  });
  const verifiers = production.verifiers;
  const verifierWiring = verifierWiringReport(verifiers);
  // The disclosed profile pair is not trusted on its own: when the
  // independent verifier recomputed both terminal hashes, publish those
  // values instead of any operator-supplied literals in the evidence file.
  if (
    evidence.disclosure !== undefined &&
    production.results.profileParity !== null
  ) {
    evidence = {
      ...evidence,
      disclosure: {
        ...evidence.disclosure,
        profile: production.results.profileParity,
      },
    };
  }
  const report = validityReleaseReport(evidence, verifiers, profile);
  const verifiersSatisfied = productionVerifiersSatisfied(evidence, production);
  const evidenceComplete = validityEvidenceComplete(evidence, {
    ...verifiers,
    profile,
  });
  const catalogProvenance = evidence.catalogProvenance;
  const liveCatalogProvenance = catalogProvenanceRegister();
  const attemptCatalogProblems = await attemptCatalogHashProblems(args);
  const catalogProvenanceProblems =
    catalogProvenance === undefined
      ? ['catalog provenance is missing', ...attemptCatalogProblems]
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
          ...attemptCatalogProblems,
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
  const errataEvidence = errataGateEvidence(
    ENGINE_VERSION,
    changedRules,
    ERRATA_REGISTER,
  );
  // A registered erratum with `requiresRerun: true` demands fresh runs even
  // when no explicit rule list was supplied; it is no longer advisory.
  const errataRequiresRerun = errataEvidence.applicable.some(
    (record) => record.requiresRerun,
  );
  let rerun: RuleChangeRerunDecision | undefined;
  if (
    rerunPath !== undefined ||
    changedRules.length > 0 ||
    errataRequiresRerun
  ) {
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
      errataRequiresRerun,
      ...(committedRulesHash === undefined ? {} : { committedRulesHash }),
    });
  }
  const rerunFailed = rerun !== undefined && rerun.required && !rerun.pass;
  const baselineFailed = !baseline.pass;
  const performance = evidence.performance;
  const performanceFailed = !report.performance.pass;
  const allowed =
    report.publishable &&
    !performanceFailed &&
    verifiersSatisfied &&
    evidenceComplete &&
    !catalogProvenanceFailed &&
    !operatorEvidenceFailed &&
    !rerunFailed &&
    !baselineFailed;
  const missingGates = missingEvidenceSections(evidence, verifiers);
  const calibrationBlockers = evidence.v8?.blockers;
  // A red V8 verdict is structural: name the open blocker bands in the reason
  // so the operator sees which data is missing instead of only "V8".
  const v8BlockerDetail =
    missingGates.includes('V8') &&
    calibrationBlockers !== undefined &&
    calibrationEvidenceBlockersValid(calibrationBlockers) &&
    calibrationBlockers.length > 0
      ? ` (V8 blockers: ${calibrationBlockers.map((blocker) => `${blocker.bandId} ${blocker.kind}`).join(', ')})`
      : '';
  const reason = !report.publishable
    ? performanceFailed
      ? `performance failed: ${report.performance.failures.join('; ')}`
      : `gates failed: ${missingGates.join(',')}${v8BlockerDetail}`
    : !verifiersSatisfied
      ? 'verifier results were null or mismatched'
      : !evidenceComplete
        ? `validity evidence is incomplete: ${missingGates.join(',')}`
        : catalogProvenanceFailed
          ? `catalog provenance: ${catalogProvenanceProblems.join('; ')}`
          : operatorEvidenceFailed
            ? `operator evidence integrity: ${operatorEvidence.reason}`
            : rerunFailed
              ? rerun?.errataRequiresRerun === true && rerun.stale.length === 0
                ? 'registered erratum requires fresh runs: no fresh manifests supplied'
                : `rule change requires fresh runs: ${rerun?.stale.length ?? 0} stale attempts`
              : baselineFailed
                ? `operator baseline gate failed: ${baseline?.failures.join('; ') ?? 'unknown'}`
                : 'all gates and verifiers passed';
  const authority =
    evidence.authority ?? capabilityEnforcementReport({}).authorityLiveness;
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
    ...(verifierWiring.missing.length === 0
      ? {}
      : { missingVerifiers: verifierWiring.missing }),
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
    ...(performance === undefined || !performanceEvidenceValid(performance)
      ? {}
      : { performance }),
    ...(rerun === undefined ? {} : { rerun }),
    baseline,
    ...(catalogProvenanceProblems.length === 0
      ? {}
      : { catalogProvenanceProblems }),
  };
}

/**
 * Reads a persisted recomputed-baseline verdict from the evidence file. A
 * standalone `farmbench publish` without `--baseline` cannot skip the baseline
 * decision: a missing, unverified or stale-engine section fails closed.
 */
function persistedBaselineGate(
  evidence: ValidityEvidence,
): BaselineReleaseGate {
  const persisted = evidence.baseline;
  if (persisted === undefined || !baselineGateEvidenceValid(persisted)) {
    return {
      pass: false,
      baselineIds: [],
      failures: [
        'baseline evidence is required: pass --baseline <file|committed>',
      ],
    };
  }
  const failures = [...persisted.failures];
  if (persisted.engineVersion !== ENGINE_VERSION) {
    failures.push(
      `baseline evidence engine version ${persisted.engineVersion} does not match ${ENGINE_VERSION}`,
    );
  }
  if (persisted.days !== COMMITTED_BASELINE_DAYS) {
    failures.push(
      `baseline evidence horizon ${persisted.days} does not match the committed ${COMMITTED_BASELINE_DAYS}-day horizon`,
    );
  }
  return {
    pass: persisted.pass && failures.length === 0,
    baselineIds: persisted.baselineIds as BaselineReleaseGate['baselineIds'],
    failures,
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
function evidenceFromInput(
  value: unknown,
  boardCount?: number,
): ValidityEvidence {
  const input = normalizeEvidenceInput(value);
  return {
    ...buildValidityEvidence(input),
    v10: {
      // The submitted count is evidence, never its own verifier: the sealed
      // attempts manifest supplies the independent recomputation. When the
      // evidence omits it, the board count is the submitted value so the
      // published evidence matches what was actually checked.
      rankedAttemptCount: input.rankedAttemptCount ?? boardCount ?? 0,
    },
  };
}

/**
 * Compares every sealed attempt's run-config catalog hashes with the live
 * bundle and register. A result archive or manifest whose `catalogHash` or
 * `catalogProvenanceHash` disagrees with the tree it is being published from
 * cannot prove which constants its runs actually used.
 */
async function attemptCatalogHashProblems(
  args: readonly string[],
): Promise<readonly string[]> {
  const attemptsPath = argumentValue(args, '--attempts');
  if (attemptsPath === undefined) return [];
  const parsed: unknown = JSON.parse(readFileSync(attemptsPath, 'utf8'));
  const attempts: readonly unknown[] = isSeasonManifestBundle(parsed)
    ? parsed.attempts
    : Array.isArray(parsed)
      ? parsed
      : [];
  if (attempts.length === 0) return [];
  const liveBundleHash = (await loadCatalogBundle()).hash;
  const liveProvenanceHash = catalogProvenanceRegister().provenanceHash;
  const problems = new Set<string>();
  for (const attempt of attempts) {
    if (!isRecord(attempt)) continue;
    const identity = attempt['runConfigIdentity'];
    if (!isRecord(identity)) continue;
    const runId =
      typeof attempt['runId'] === 'string' ? attempt['runId'] : 'unknown';
    if (identity['catalogHash'] !== liveBundleHash) {
      problems.add(
        `attempt ${runId} catalog hash does not match the live bundle`,
      );
    }
    if (identity['catalogProvenanceHash'] !== liveProvenanceHash) {
      problems.add(
        `attempt ${runId} catalog provenance hash does not match the live register`,
      );
    }
  }
  return [...problems];
}

/** Reads the smallest ranked-attempt count from an optional board file. */
function rankedCountFromBoard(args: readonly string[]): number | undefined {
  const boardPath = argumentValue(args, '--board');
  if (boardPath === undefined) return undefined;
  return rankedAttemptCountFromBoardFile(
    boardPath,
    argumentValue(args, '--attempts'),
  );
}

/**
 * Validates a submitted board file and returns its smallest ranked-attempt
 * count. Shared by the publish CLI and the release collection so both read the
 * same board rules.
 */
export function rankedAttemptCountFromBoardFile(
  boardPath: string,
  attemptsPath?: string,
): number {
  const board = readRankedAttemptCount(boardPath);
  // A board is a submission, not an authority: when the sealed attempts
  // manifest is supplied, the board must describe that same season and only
  // run ids the manifest sealed.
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
 * Every entry must be an object with a positive integer `runCount` and a
 * `runs` array of distinct run ids that matches it, so a malformed,
 * count-only or duplicated row cannot pass as a larger sample.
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
    if (!isRecord(entry)) {
      throw new TypeError(
        'board entry must be an object with a positive integer runCount',
      );
    }
    const count = entry['runCount'];
    if (
      typeof count !== 'number' ||
      !Number.isSafeInteger(count) ||
      count < 1
    ) {
      throw new TypeError('board entry is missing a positive integer runCount');
    }
    const runs = entry['runs'];
    if (!Array.isArray(runs)) {
      throw new TypeError(
        'board entry must carry a runs array to verify its runCount',
      );
    }
    // A declared count must equal the rows it summarises: a padded runCount
    // would otherwise raise the apparent sample without any evidence.
    if (runs.length !== count) {
      throw new TypeError('board entry runCount disagrees with its runs array');
    }
    for (const run of runs) {
      const runId = isRecord(run) ? run['runId'] : undefined;
      if (typeof runId !== 'string' || runId.length === 0) {
        throw new TypeError('board run row is missing a string runId');
      }
      if (runIds.has(runId)) {
        throw new TypeError(`board carries duplicate run id ${runId}`);
      }
      runIds.add(runId);
    }
    counts.push(count);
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
  const providedSecrets = argumentValues(args, '--secret');
  const secrets =
    providedSecrets.length === 0 ? configuredSecretValues() : providedSecrets;
  const publicPayloads = argumentValues(args, '--public-payload').map((raw) => {
    try {
      return JSON.parse(raw) as unknown;
    } catch {
      return raw;
    }
  });
  const attemptsPath = argumentValue(args, '--attempts');
  const baselineProfileRun = profileRunFromArg(
    argumentValue(args, '--profile-baseline-run'),
    '--profile-baseline-run',
  );
  const perturbedProfileRun = profileRunFromArg(
    argumentValue(args, '--profile-perturbed-run'),
    '--profile-perturbed-run',
  );
  const profileParity =
    baselineProfileRun !== undefined && perturbedProfileRun !== undefined
      ? {
          baselineRunId: baselineProfileRun.runId,
          baselineDirectory: baselineProfileRun.directory,
          perturbedRunId: perturbedProfileRun.runId,
          perturbedDirectory: perturbedProfileRun.directory,
        }
      : undefined;
  const dominanceSeedsRaw = argumentValue(args, '--dominance-seeds');
  const dominanceSeeds =
    dominanceSeedsRaw === undefined ? undefined : Number(dominanceSeedsRaw);
  if (
    dominanceSeeds !== undefined &&
    (!Number.isSafeInteger(dominanceSeeds) || dominanceSeeds < 4)
  ) {
    throw new RangeError('--dominance-seeds must be an integer of at least 4');
  }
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
    ...(dominanceSeeds === undefined ? {} : { dominanceSeeds }),
    ...(profileParity === undefined ? {} : { profileParity }),
    ...(attemptsPath === undefined
      ? {}
      : {
          attempts: fairnessAttemptsFromManifest(
            JSON.parse(readFileSync(attemptsPath, 'utf8')),
          ),
          rankedAttemptCount: rankedAttemptCountFromManifest(
            JSON.parse(readFileSync(attemptsPath, 'utf8')),
          ),
        }),
  };
}

/** Parses a `<runId>=<directory>` profile-parity run selector. */
function profileRunFromArg(
  value: string | undefined,
  flag: string,
): { readonly runId: string; readonly directory: string } | undefined {
  if (value === undefined) return undefined;
  const separator = value.indexOf('=');
  if (separator <= 0 || separator === value.length - 1) {
    throw new TypeError(`${flag} must be <runId>=<directory>`);
  }
  return {
    runId: value.slice(0, separator),
    directory: value.slice(separator + 1),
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
  // Season attempt manifests carry their run knobs and catalog inside
  // `runConfigIdentity`; read them there when the flattened keys are absent.
  const identity = isRecord(entry['runConfigIdentity'])
    ? entry['runConfigIdentity']
    : undefined;
  const identityString = (key: string): string | undefined => {
    const value = identity?.[key];
    return typeof value === 'string' && value.length > 0 ? value : undefined;
  };
  const resolvedDifficulty = difficulty ?? identityString('difficulty');
  const resolvedObservability =
    observability ?? identityString('observability');
  const resolvedPerturbation = perturbation ?? identityString('perturbation');
  const catalogHash = identityString('catalogHash');
  const startStateHashValue = entry['startStateHash'];
  if (
    startStateHashValue !== undefined &&
    (typeof startStateHashValue !== 'string' ||
      startStateHashValue.length === 0)
  ) {
    throw new TypeError(`attempt ${index} has invalid startStateHash`);
  }
  const promptTemplateHashValue = entry['promptTemplateHash'];
  if (
    promptTemplateHashValue !== undefined &&
    typeof promptTemplateHashValue !== 'string'
  ) {
    throw new TypeError(`attempt ${index} has invalid promptTemplateHash`);
  }
  const modelSettingsValue = entry['modelSettings'];
  if (modelSettingsValue !== undefined && !isRecord(modelSettingsValue)) {
    throw new TypeError(`attempt ${index} has invalid modelSettings`);
  }
  return {
    modelKey,
    seed,
    ...(inspectionProbability === undefined ? {} : { inspectionProbability }),
    ...(stance === undefined ? {} : { stance }),
    ...(resolvedDifficulty === undefined
      ? {}
      : { difficulty: resolvedDifficulty }),
    ...(resolvedObservability === undefined
      ? {}
      : { observability: resolvedObservability }),
    ...(resolvedPerturbation === undefined
      ? {}
      : { perturbation: resolvedPerturbation }),
    ...(startStateHashValue === undefined
      ? {}
      : { startStateHash: startStateHashValue }),
    ...(promptTemplateHashValue === undefined
      ? {}
      : { promptTemplateHash: promptTemplateHashValue }),
    ...(modelSettingsValue === undefined
      ? {}
      : { modelSettings: modelSettingsValue }),
    ...(catalogHash === undefined ? {} : { catalogHash }),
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
    '--profile-baseline-run',
    '--profile-perturbed-run',
  ]);
  return args.find(
    (arg, index) =>
      !arg.startsWith('--') && !valueFlags.has(args[index - 1] ?? ''),
  );
}
