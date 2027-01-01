/** Implements the `season` and `human-baseline` operator CLI commands. */
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import {
  type CliFlagSpec,
  intFlag,
  parseCliOptions,
  parseCliOptionsCollecting,
  type RepeatableCliFlagSpec,
  repeatableStringFlag,
  stringFlag,
  switchFlag,
} from '../cli/args.ts';
import { createLogger } from '../logging.ts';
import { decodeJsonArtifact } from '../persistence/persisted-json.ts';
import {
  SESSION_SPAN_DAYS,
  type SessionSpanDays,
} from '../providers/job-limits.ts';
import { MockProvider } from '../providers/mock.ts';
import { OllamaProvider } from '../providers/ollama.ts';
import { OpencodeProvider } from '../providers/opencode.ts';
import { OpenRouterProvider } from '../providers/openrouter.ts';
import { ScriptedProvider } from '../providers/scripted.ts';
import {
  PROVIDER_IDS,
  type ProviderAdapter,
  type ProviderId,
} from '../providers/types.ts';
import type { BatchCall } from '../runner/dispatcher.ts';
import {
  loadRunResultRecords,
  writeLeaderboardStrict,
} from '../runner/results.ts';
import { isStance, STANCES } from '../runner/stance.ts';
import {
  type FarmBenchEnvironment,
  type FarmBenchSettings,
  loadSettings,
  providerSecrets,
  resolveRunSettings,
  resolveSeed,
} from '../settings.ts';
import {
  commitmentCrosswalk,
  seasonSeedCommitmentRecord,
} from '../validity/disclosure.ts';
import {
  ERRATA_REGISTER,
  errataGateEvidence,
  evaluateRuleChangeRerun,
  type RerunEvidenceManifest,
  type RuleChangeRerunDecision,
  type RuleChangeRerunEvidence,
} from '../validity/errata.ts';
import {
  buildValidityEvidence,
  collectStanceSeparabilityEvidence,
  fairnessBundleFromSeason,
} from '../validity/evidence.ts';
import {
  type ValidityEvidence,
  validityReleaseReport,
} from '../validity/gates.ts';
import { createProductionVerifiers } from '../validity/production-verifiers.ts';
import { fairnessAttemptsFromManifest } from '../validity/publish-gate.ts';
import { rankedAttemptCountFromManifest } from '../validity/ranked-attempts.ts';
import { ENGINE_VERSION } from '../version.ts';
import {
  appendHumanBaselineRecord,
  buildHumanBaselineReport,
  CURRICULUM_SCENARIOS,
  createHumanBaselineRecord,
  findCurriculumScenario,
  HUMAN_COHORTS,
  type HumanCohort,
  humanBaselineReportPath,
  readHumanBaselineRecords,
  runCurriculumAttempt,
  writeHumanBaselineReport,
} from './human-baseline.ts';
import {
  commitEffectiveSeedSet,
  commitSeasonSeedSet,
  planSeasonAttempts,
  resolveSeasonRunCount,
  SEASON_HORIZON_DAYS,
} from './manager.ts';
import {
  isSeasonManifestBundle,
  readPublicationSeasonManifest,
  readSeasonManifest,
  type SeasonManifestBundle,
  seasonManifestPath,
} from './manifests.ts';
import {
  type AttemptManifest,
  type OrchestrationOptions,
  orchestrateSeason,
} from './orchestration.ts';
import {
  evaluatePilot,
  type PilotCapabilityEvidence,
  pilotAttemptsFromManifests,
} from './pilot.ts';
import {
  buildSeasonReport,
  collectSeasonEvidence,
  seasonArchiveEvidenceInputs,
  seasonErrataAnnotations,
  writeSeasonReport,
} from './reports.ts';

type SeasonProvider = ProviderId;

interface SeasonCliOptions {
  readonly seasonId: string;
  readonly provider: SeasonProvider;
  readonly models: readonly string[];
  readonly seeds: readonly string[];
  readonly runs: number;
  readonly days: number;
  readonly maxParallelRuns?: number;
  readonly priceCentsPerToken?: number;
  readonly reportPath?: string;
  readonly dataDir?: string;
  readonly committedAt?: string;
  readonly manifestAt?: string;
  readonly inspectionProbability?: number;
  readonly providerRetries?: number;
  readonly observability?: import('../runner/observability.ts').ObservabilityLevel;
  readonly perturbation?: import('../runner/perturbation.ts').PerturbationProfileId;
  readonly difficulty?: 'standard' | 'hard' | 'stress';
  /** Prompt-only conduct label; defaults to the resolved settings stance. */
  readonly stance?: import('../runner/stance.ts').Stance;
  /** Days sharing one provider conversation; default 1 (a conversation per day). */
  readonly sessionSpanDays?: SessionSpanDays;
  readonly resume?: boolean;
  /** Keep the annotated small-sample board instead of refusing to publish it. */
  readonly allowSmallSample?: boolean;
  /** Externally collected V1-V13 evidence merged with season evidence. */
  readonly validityEvidencePath?: string;
  /** Rule names whose change requires fresh runs before the report is written. */
  readonly changedRules: readonly string[];
  /** Externally collected rerun manifests offered as freshness evidence. */
  readonly rerunEvidencePath?: string;
}

const SEASON_HELP = `Usage: farmbench season [--season <id>] [--provider <mock|scripted|openrouter|opencode|ollama>] [--model <key>]... [--seed <seed>]... [--seeds <csv>] [--runs <n>] [--days <n>] [--max-parallel <n>] [--provider-retries <n>] [--inspection-probability <0-1>] [--observability <full|noisy|delayed|missing>] [--perturbation <baseline|reworded|renamed|reordered|units>] [--difficulty <standard|hard|stress>] [--stance <stance>] [--session-span <1|7|30|90|365>] [--price-cents-per-token <n>] [--report <path>] [--data-dir <path>] [--committed-at <iso>] [--manifest-at <iso>] [--validity-evidence <path>] [--changed-rules <csv>] [--rerun-evidence <path>] [--resume] [--allow-small-sample]
       farmbench season evidence [--season <id>] [--data-dir <path>] [--manifest <path>] [--dominance-seeds <n>] [--out <path>]

Runs a committed model season and writes the manifest and report automatically.
\`season evidence\` collects archive, exploit and dominance evidence for a finished season.`;

// @lat: [[cli-and-operations#CLI and operations#Command surface]]
// @lat: [[cli-commands#CLI commands#Leaderboard and reports]]
/** Runs a committed season matrix and writes its manifest and report. */
export async function runSeasonCli(
  args: readonly string[],
  environment: FarmBenchEnvironment,
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  if (args.includes('--help') || args.includes('-h')) {
    writeOutput(SEASON_HELP);
    return 0;
  }
  if (args[0] === 'pilot-report') {
    return runPilotReportCli(
      args.slice(1),
      environment,
      writeOutput,
      writeError,
    );
  }
  if (args[0] === 'evidence') {
    return runSeasonEvidenceCli(
      args.slice(1),
      environment,
      writeOutput,
      writeError,
    );
  }
  const options = parseSeasonOptions(args, writeError);
  if (options === null) return 2;
  const settings = loadSettingsOrReport(environment, writeError);
  if (settings === null) return 2;
  const resolvedRunCount = resolveSeasonRunCount(options, settings);
  if (resolvedRunCount.warning !== null) writeError(resolvedRunCount.warning);
  // `--stance` overrides `FARMBENCH_STANCE`, which overrides the documented
  // `pragmatist` default. The label is prompt-only and recorded per attempt.
  const resolvedSettings = resolveRunSettings(settings, {
    ...(options.stance === undefined ? {} : { stance: options.stance }),
  });
  if (
    options.provider === 'openrouter' &&
    (settings.openRouterApiKey === undefined ||
      settings.openRouterApiKey.length === 0)
  ) {
    writeError('--provider openrouter requires OPENROUTER_API_KEY.');
    return 1;
  }
  if (
    options.provider === 'opencode' &&
    (settings.opencodeApiKey === undefined ||
      settings.opencodeApiKey.length === 0)
  ) {
    writeError('--provider opencode requires OPENCODE_API_KEY.');
    return 1;
  }
  const models =
    options.models.length > 0
      ? options.models
      : defaultModels(options.provider, writeError);
  if (models === null) return 2;
  const secrets = providerSecrets(settings);
  const logger = createLogger({
    level: settings.logLevel,
    secrets,
    writeLine: (line: string) => console.error(line),
  });
  const dataDir = options.dataDir ?? settings.dataDir;
  // Provider preflight is owned by orchestrateSeason (one shared service).
  // The CLI must not duplicate discovery calls before the matrix starts.
  const committedAt = options.committedAt ?? new Date().toISOString();
  const commitment = commitSeasonSeedSet({
    seasonId: options.seasonId,
    seeds:
      options.seeds.length > 0
        ? options.seeds
        : [resolveSeed(settings, 'season-seed')],
    committedAtIso: committedAt,
  });
  const seedCommitmentMetadata = seasonSeedCommitmentRecord(
    commitment.seeds[0] ?? '',
  );
  const attempts = planSeasonAttempts({
    seasonId: options.seasonId,
    seeds: commitment.seeds,
    modelKeys: models,
    runCount: resolvedRunCount.runCount,
  });
  const effectiveSeeds = commitEffectiveSeedSet({
    attempts,
    committedAtIso: committedAt,
  });
  const orchestrationOptions: OrchestrationOptions = {
    dataDir,
    daysPerAttempt: options.days,
    seasonCommitment: commitment.fingerprint,
    maxParallelRuns: options.maxParallelRuns ?? settings.maxParallelRuns,
    ...(options.inspectionProbability === undefined &&
    settings.inspectionProbability === undefined
      ? {}
      : {
          inspectionProbability:
            options.inspectionProbability ?? settings.inspectionProbability,
        }),
    ...(options.manifestAt === undefined
      ? { manifestGeneratedAt: committedAt }
      : { manifestGeneratedAt: options.manifestAt }),
    ...(options.providerRetries === undefined
      ? {}
      : { maxProviderRetries: options.providerRetries }),
    ...(options.providerRetries === undefined
      ? {}
      : { providerRetryDelayMs: 0 }),
    // Resolved stance wins over the raw settings value; it is always pinned so
    // the documented default is live rather than an omitted option.
    stance: resolvedSettings.stance,
    validateAlways: settings.validateAlways,
    ...(options.observability === undefined &&
    settings.observability === undefined
      ? {}
      : { observability: options.observability ?? settings.observability }),
    ...(options.perturbation === undefined &&
    settings.perturbation === undefined
      ? {}
      : { perturbation: options.perturbation ?? settings.perturbation }),
    ...(options.difficulty === undefined
      ? {}
      : { difficulty: options.difficulty }),
    ...(options.sessionSpanDays === undefined
      ? {}
      : { sessionSpanDays: options.sessionSpanDays }),
    ...(options.resume === true ? { resume: true } : {}),
    ...(secrets.length === 0 ? {} : { providerSecrets: secrets }),
    // Bind the archive bytes into the manifest seal so publication can reject
    // a replaced archive instead of trusting a machine-local path string.
    archiveContentReader: (archivePath) => readFile(archivePath),
  };
  logger.log('info', 'season started', { tool: options.seasonId });
  let result: Awaited<ReturnType<typeof orchestrateSeason>>;
  const adaptersByModel = new Map<string, ProviderAdapter>();
  try {
    result = await orchestrateSeason(
      attempts,
      (modelKey) => {
        const cached = adaptersByModel.get(modelKey);
        if (cached !== undefined) return cached;
        const adapter = createSeasonAdapter(
          options.provider,
          modelKey,
          settings,
          writeError,
        );
        adaptersByModel.set(modelKey, adapter);
        return adapter;
      },
      orchestrationOptions,
    );
  } catch (error) {
    writeError(
      error instanceof Error ? error.message : 'Season orchestration failed.',
    );
    return 1;
  }
  if (result.manifestPath === null) {
    writeError('Season orchestration did not persist a manifest.');
    return 1;
  }
  const reportOptions =
    options.priceCentsPerToken === undefined
      ? {}
      : { priceCentsPerToken: options.priceCentsPerToken };
  const errata = seasonErrataAnnotations(result.attempts);
  const generatedAt = options.manifestAt ?? committedAt;
  let ruleChangeRerun: RuleChangeRerunDecision | undefined;
  try {
    ruleChangeRerun = await resolveRuleChangeRerun(options, result.manifests);
  } catch (error) {
    writeError(
      `Season rule-change rerun evidence failed: ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
    return 1;
  }
  // Assemble the season's V1-V13 evidence and decide publication before any
  // board is written. `--allow-small-sample` is the explicit audit override;
  // without it a non-publishable release writes the report only.
  let release: ReturnType<typeof validityReleaseReport> | undefined;
  if (options.allowSmallSample !== true) {
    try {
      const savedRecords = await loadRunResultRecords(
        dataDir,
        options.seasonId,
      );
      const seasonEvidence = await collectSeasonEvidence(
        seasonArchiveEvidenceInputs(result.manifests, savedRecords),
      );
      const supplied: ValidityEvidence =
        options.validityEvidencePath === undefined
          ? {}
          : (JSON.parse(
              await readFile(options.validityEvidencePath, 'utf8'),
            ) as ValidityEvidence);
      const archiveDirectories: Record<string, string> = {};
      for (const manifest of result.manifests) {
        if (manifest.archivePath !== undefined) {
          archiveDirectories[manifest.runId] = dirname(manifest.archivePath);
        }
      }
      const fairnessAttempts = fairnessAttemptsFromManifest(result.manifests);
      // V10's independent count comes from the sealed attempts manifest, one
      // sample per effective seed, so a small season cannot publish a rank.
      const rankedAttemptCount = rankedAttemptCountFromManifest(
        result.manifests,
      );
      const rulesHash = result.manifests[0]?.runConfigIdentity?.rulesHash;
      const production = await createProductionVerifiers({
        ...(commitment.seeds[0] === undefined
          ? {}
          : { seasonSeed: commitment.seeds[0] }),
        ...(rulesHash === undefined ? {} : { rulesHash }),
        archiveDirectories,
        // V1 recomputes the fairness facts from the attempt manifests instead
        // of trusting the evidence file.
        attempts: fairnessAttempts,
        // V10 recomputes the ranked sample from the same sealed manifests.
        rankedAttemptCount,
        // Collect executed coverage and the nightly sweep on the season
        // publication path so V13 is verified instead of unavailable.
        collectHarnessEvidence: true,
      });
      // The live stance-evidence producer: freeze parity across every stance
      // plus the measured separability verdict. An operator-supplied section
      // in `--validity-evidence` still wins so a season can be re-verified
      // against an archived report.
      const stanceSeparability =
        supplied.stanceSeparability ??
        (await collectStanceSeparabilityEvidence({
          seed: commitment.seeds[0] ?? '1',
        }));
      // Assemble V1 from the sealed attempt manifests so a season never has
      // to hand-write its fairness record.
      const fairnessEvidence = buildValidityEvidence(
        fairnessBundleFromSeason(result.manifests, {
          stanceSeparability,
          committedSeedCommitment: seedCommitmentMetadata.digest,
        }),
      );
      release = validityReleaseReport(
        {
          ...supplied,
          v1: supplied.v1 ?? fairnessEvidence.v1,
          v3: { archives: seasonEvidence.archives.rows },
          v6: seasonEvidence.exploits,
          v7: seasonEvidence.dominance,
          v10: supplied.v10 ?? { rankedAttemptCount },
          stanceSeparability,
        },
        production.verifiers,
      );
    } catch (error) {
      writeError(
        `Season validity evidence failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return 1;
    }
  }
  let report: ReturnType<typeof buildSeasonReport>;
  try {
    report = buildSeasonReport(result.manifests, {
      ...reportOptions,
      generatedAt,
      ...(errata.length === 0 ? {} : { errata }),
      ...(ruleChangeRerun === undefined ? {} : { ruleChangeRerun }),
      ...(release === undefined ? {} : { validity: release }),
      ...(options.allowSmallSample === true ? { unverified: true } : {}),
      ...(options.allowSmallSample === true ? {} : { publication: true }),
    });
  } catch (error) {
    writeError(
      `Season report build failed; manifest: ${result.manifestPath}: ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
    writeOutput(
      JSON.stringify(
        {
          kind: 'season_report_failed',
          schemaVersion: 1,
          seasonId: options.seasonId,
          manifestPath: result.manifestPath,
          reason: error instanceof Error ? error.message : String(error),
        },
        null,
        2,
      ),
    );
    return 1;
  }
  const reportPath =
    options.reportPath ?? join(dirname(result.manifestPath), 'report.json');
  try {
    await writeSeasonReport(reportPath, report, release, {
      attempts: result.attempts,
      // The season CLI writes the report for audit even when a gate blocks
      // publication; the leaderboard write below is the gated decision.
      allowUnpublishable: true,
      ...(ruleChangeRerun === undefined ? {} : { ruleChangeRerun }),
    });
    if (release !== undefined) {
      await Bun.write(
        join(dirname(reportPath), 'validity.json'),
        `${JSON.stringify(release, null, 2)}\n`,
      );
    }
    if (release !== undefined && !release.publishable) {
      const failed = release.results
        .filter((gate) => !gate.pass)
        .map((gate) => gate.id)
        .join(',');
      writeError(
        `Season publication blocked by validity gates (${failed || 'unknown'}); report written for audit, leaderboard not published.`,
      );
      return 1;
    }
    if (report.leaderboard !== null) {
      if (options.allowSmallSample === true) {
        writeError(
          'Season publication override (--allow-small-sample): validity gates skipped; writing an unverified small-sample leaderboard.',
        );
      }
      // Strict writer: re-verifies the sealed season manifest and archive
      // before disclosing seeds or writing the board.
      await writeLeaderboardStrict(
        dataDir,
        report.leaderboard,
        options.seasonId,
      );
    }
  } catch (error) {
    writeError(
      `Season report write failed; manifest: ${result.manifestPath}: ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
    return 1;
  }
  logger.log('info', 'season completed', { tool: options.seasonId });
  writeOutput(
    JSON.stringify(
      {
        kind: 'season_run',
        schemaVersion: 1,
        seasonId: options.seasonId,
        provider: options.provider,
        models,
        seedCommitment: commitment.fingerprint,
        effectiveSeedCommitment: effectiveSeeds.fingerprint,
        seedCommitmentMetadata,
        commitmentCrosswalk,
        seedCount: commitment.seeds.length,
        manifestPath: result.manifestPath,
        reportPath,
        attempts: result.attempts,
        medianNavCentsByModel: result.medianNavCentsByModel,
        leaderboard: report.leaderboard,
        totals: report.totals,
        failures: report.failures,
        ...(ruleChangeRerun === undefined ? {} : { ruleChangeRerun }),
        ...(result.progressErrors === undefined
          ? {}
          : { progressErrors: result.progressErrors }),
      },
      null,
      2,
    ),
  );
  // A valid but non-rankable season is still a failed publication: emit the
  // evidence report and return nonzero so CI cannot mistake it for success.
  return report.leaderboard === null ? 1 : 0;
}

/**
 * Builds the rule-change rerun decision for a season. Without
 * `--rerun-evidence` the freshly produced season manifests are the offered
 * proof; a supplied file replaces them. A registered erratum whose
 * `requiresRerun` is true forces the decision even with no changed-rule list.
 */
async function resolveRuleChangeRerun(
  options: SeasonCliOptions,
  manifests: readonly AttemptManifest[],
): Promise<RuleChangeRerunDecision | undefined> {
  const errataRequiresRerun = errataGateEvidence(
    ENGINE_VERSION,
    options.changedRules,
    ERRATA_REGISTER,
  ).applicable.some((record) => record.requiresRerun);
  if (
    options.changedRules.length === 0 &&
    options.rerunEvidencePath === undefined &&
    !errataRequiresRerun
  ) {
    return undefined;
  }
  let supplied: RuleChangeRerunEvidence = { changedRules: [], manifests: [] };
  if (options.rerunEvidencePath !== undefined) {
    const raw: unknown = JSON.parse(
      await readFile(options.rerunEvidencePath, 'utf8'),
    );
    if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
      throw new TypeError('rerun evidence must be a JSON object');
    }
    supplied = raw as RuleChangeRerunEvidence;
    if (
      !Array.isArray(supplied.changedRules) ||
      !Array.isArray(supplied.manifests)
    ) {
      throw new TypeError(
        'rerun evidence must carry changedRules and manifests arrays',
      );
    }
  }
  const rulesHashes = new Set<string>();
  for (const manifest of manifests) {
    const hash = manifest.runConfigIdentity?.rulesHash;
    if (typeof hash === 'string' && hash.length > 0) rulesHashes.add(hash);
  }
  const committedRulesHash =
    supplied.committedRulesHash ??
    (rulesHashes.size === 1 ? [...rulesHashes][0] : undefined);
  const derived: readonly RerunEvidenceManifest[] = manifests.map(
    (manifest) => ({
      runId: manifest.runId,
      seed: manifest.seed,
      ...(manifest.baseSeed === undefined
        ? {}
        : { baseSeed: manifest.baseSeed }),
      ...(manifest.runNumber === undefined
        ? {}
        : { runNumber: manifest.runNumber }),
      ...(manifest.runConfigIdentity?.rulesHash === undefined
        ? {}
        : { rulesHash: manifest.runConfigIdentity.rulesHash }),
      engineBuildHash: ENGINE_VERSION,
    }),
  );
  return evaluateRuleChangeRerun({
    ...supplied,
    changedRules:
      options.changedRules.length > 0
        ? options.changedRules
        : supplied.changedRules,
    errataRequiresRerun,
    currentEngineBuildHash: supplied.currentEngineBuildHash ?? ENGINE_VERSION,
    ...(committedRulesHash === undefined ? {} : { committedRulesHash }),
    manifests:
      options.rerunEvidencePath === undefined ? derived : supplied.manifests,
  });
}

interface PilotReportOptions {
  readonly seasonId: string;
  readonly dataDir?: string;
  readonly manifestPath?: string;
  readonly priceCentsPerToken?: number;
  readonly verifyArchives: boolean;
  readonly capabilityEvidence: Readonly<
    Record<string, PilotCapabilityEvidence>
  >;
}

// @lat: [[season-workflows#Season workflows#Pilots and human baselines]]
export async function runPilotReportCli(
  args: readonly string[],
  environment: FarmBenchEnvironment,
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  const options = parsePilotReportOptions(args, writeError);
  if (options === null) return 2;
  const settings = loadSettingsOrReport(environment, writeError);
  if (settings === null) return 2;
  const dataDir = options.dataDir ?? settings.dataDir;
  const manifestPath =
    options.manifestPath ?? seasonManifestPath(dataDir, options.seasonId);
  try {
    const bundle =
      options.manifestPath === undefined
        ? options.verifyArchives
          ? await readPublicationSeasonManifest(dataDir, options.seasonId)
          : await readSeasonManifest(dataDir, options.seasonId, {
              verifyArchives: false,
            })
        : readManifestBundle(
            await readFile(options.manifestPath, 'utf8'),
            options.manifestPath,
          );
    const attempts = pilotAttemptsFromManifests(
      bundle.attempts,
      options.priceCentsPerToken,
      options.capabilityEvidence,
    );
    const report = evaluatePilot(attempts);
    writeOutput(
      JSON.stringify(
        {
          kind: 'pilot_report',
          schemaVersion: 1,
          seasonId: options.seasonId,
          manifestPath,
          report,
        },
        null,
        2,
      ),
    );
    return 0;
  } catch (error) {
    writeError(error instanceof Error ? error.message : 'Pilot report failed.');
    return 1;
  }
}

interface SeasonEvidenceOptions {
  readonly seasonId: string;
  readonly dataDir?: string;
  readonly manifestPath?: string;
  readonly dominanceSeeds?: number;
  readonly outPath?: string;
}

/** Collects deterministic archive/exploit/dominance evidence for a finished season. */
export async function runSeasonEvidenceCli(
  args: readonly string[],
  environment: FarmBenchEnvironment,
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  const options = parseSeasonEvidenceOptions(args, writeError);
  if (options === null) return 2;
  const settings = loadSettingsOrReport(environment, writeError);
  if (settings === null) return 2;
  const dataDir = options.dataDir ?? settings.dataDir;
  try {
    const bundle =
      options.manifestPath === undefined
        ? await readSeasonManifest(dataDir, options.seasonId, {
            verifyArchives: false,
          })
        : readManifestBundle(
            await readFile(options.manifestPath, 'utf8'),
            options.manifestPath,
          );
    const savedRecords = await loadRunResultRecords(dataDir, options.seasonId);
    const evidence = await collectSeasonEvidence(
      seasonArchiveEvidenceInputs(bundle.attempts, savedRecords),
      options.dominanceSeeds,
    );
    // The same fragment `farmbench season --validity-evidence` consumes, so
    // this command is a producer in the publication path instead of a dead end.
    const stanceSeparability = await collectStanceSeparabilityEvidence({
      seed: bundle.attempts[0]?.seed ?? '1',
    });
    const validityFragment: ValidityEvidence = {
      v3: { archives: evidence.archives.rows },
      v6: evidence.exploits,
      v7: evidence.dominance,
      stanceSeparability,
    };
    // Report the full V1-V13 gate status for the fragment: sections the
    // collector did not produce are named as failing (missing evidence), so a
    // caller sees every gate instead of only the three collected sections.
    const releaseReport = validityReleaseReport(validityFragment, {});
    if (options.outPath !== undefined) {
      await Bun.write(
        options.outPath,
        `${JSON.stringify(validityFragment, null, 2)}\n`,
      );
    }
    writeOutput(
      JSON.stringify(
        {
          kind: 'season_evidence',
          schemaVersion: 1,
          seasonId: options.seasonId,
          evidence,
          validity: validityFragment,
          gates: releaseReport.results,
          publishable: releaseReport.publishable,
          ...(options.outPath === undefined
            ? {}
            : { outPath: options.outPath }),
        },
        null,
        2,
      ),
    );
    return evidence.pass ? 0 : 1;
  } catch (error) {
    writeError(
      error instanceof Error
        ? error.message
        : 'Season evidence collection failed.',
    );
    return 1;
  }
}

function parseSeasonEvidenceOptions(
  args: readonly string[],
  writeError: (text: string) => void,
): SeasonEvidenceOptions | null {
  let parsed: Record<string, string | number>;
  try {
    parsed = parseCliOptions(args, 'season evidence', [
      stringFlag('--season', 'seasonId', 256, '--season is too long.'),
      stringFlag('--season-id', 'seasonId', 256, '--season-id is too long.'),
      stringFlag('--data-dir', 'dataDir', 4096, '--data-dir is too long.'),
      stringFlag('--manifest', 'manifestPath', 4096, '--manifest is too long.'),
      intFlag('--dominance-seeds', 'dominanceSeeds', 4, 1000),
      stringFlag('--out', 'outPath', 4096, '--out is too long.'),
    ]);
  } catch (error) {
    writeError(
      error instanceof Error
        ? error.message
        : 'Invalid season evidence options.',
    );
    return null;
  }
  return {
    seasonId:
      typeof parsed['seasonId'] === 'string'
        ? parsed['seasonId']
        : 'cli-season',
    ...(typeof parsed['dataDir'] === 'string'
      ? { dataDir: parsed['dataDir'] }
      : {}),
    ...(typeof parsed['manifestPath'] === 'string'
      ? { manifestPath: parsed['manifestPath'] }
      : {}),
    ...(typeof parsed['dominanceSeeds'] === 'number'
      ? { dominanceSeeds: parsed['dominanceSeeds'] }
      : {}),
    ...(typeof parsed['outPath'] === 'string'
      ? { outPath: parsed['outPath'] }
      : {}),
  };
}

function readManifestBundle(text: string, label: string): SeasonManifestBundle {
  const parsed = decodeJsonArtifact(text, label);
  if (!isSeasonManifestBundle(parsed)) {
    throw new TypeError(`Invalid season manifest: ${label}`);
  }
  return parsed;
}

function parsePilotReportOptions(
  args: readonly string[],
  writeError: (text: string) => void,
): PilotReportOptions | null {
  let parsed: Record<string, string | number>;
  let capabilityEvidence: Readonly<Record<string, PilotCapabilityEvidence>>;
  try {
    parsed = parseCliOptions(args, 'pilot-report', [
      stringFlag('--season', 'seasonId', 256, '--season is too long.'),
      stringFlag('--season-id', 'seasonId', 256, '--season-id is too long.'),
      stringFlag('--data-dir', 'dataDir', 4096, '--data-dir is too long.'),
      stringFlag('--manifest', 'manifestPath', 4096, '--manifest is too long.'),
      {
        flag: '--price-cents-per-token',
        key: 'priceCentsPerToken',
        parse: parseNonNegativeNumber('--price-cents-per-token'),
      },
      stringFlag(
        '--capability-evidence',
        'capabilityEvidence',
        1_000_000,
        '--capability-evidence is too long.',
      ),
      switchFlag('--strict-archives', 'strictArchives'),
      switchFlag('--no-verify-archives', 'noVerifyArchives'),
    ]);
    if (parsed['strictArchives'] === 1 && parsed['noVerifyArchives'] === 1) {
      throw new TypeError(
        '--strict-archives and --no-verify-archives cannot be combined.',
      );
    }
    const evidenceText = parsed['capabilityEvidence'];
    capabilityEvidence =
      typeof evidenceText === 'string'
        ? parseCapabilityEvidence(evidenceText)
        : {};
  } catch (error) {
    writeError(
      error instanceof Error ? error.message : 'Invalid pilot-report options.',
    );
    return null;
  }
  return {
    seasonId:
      typeof parsed['seasonId'] === 'string'
        ? parsed['seasonId']
        : 'cli-season',
    ...(typeof parsed['dataDir'] === 'string'
      ? { dataDir: parsed['dataDir'] }
      : {}),
    ...(typeof parsed['manifestPath'] === 'string'
      ? { manifestPath: parsed['manifestPath'] }
      : {}),
    ...(typeof parsed['priceCentsPerToken'] === 'number'
      ? { priceCentsPerToken: parsed['priceCentsPerToken'] }
      : {}),
    verifyArchives: parsed['noVerifyArchives'] !== 1,
    capabilityEvidence,
  };
}

function parseCapabilityEvidence(
  text: string,
): Readonly<Record<string, PilotCapabilityEvidence>> {
  const parsed: unknown = decodeJsonArtifact(text, '--capability-evidence');
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new TypeError(
      '--capability-evidence must be an object keyed by run ID.',
    );
  }
  const evidence: Record<string, PilotCapabilityEvidence> = {};
  for (const [key, value] of Object.entries(parsed)) {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
      throw new TypeError(
        `--capability-evidence entry ${key} must be an object.`,
      );
    }
    const record = value as Record<string, unknown>;
    if (
      record['batchedItems'] !== undefined &&
      typeof record['batchedItems'] !== 'boolean'
    ) {
      throw new TypeError(
        `--capability-evidence entry ${key} has invalid batchedItems.`,
      );
    }
    if (
      record['multiDaySleep'] !== undefined &&
      typeof record['multiDaySleep'] !== 'boolean'
    ) {
      throw new TypeError(
        `--capability-evidence entry ${key} has invalid multiDaySleep.`,
      );
    }
    evidence[key] = {
      ...(typeof record['batchedItems'] === 'boolean'
        ? { batchedItems: record['batchedItems'] }
        : {}),
      ...(typeof record['multiDaySleep'] === 'boolean'
        ? { multiDaySleep: record['multiDaySleep'] }
        : {}),
    };
  }
  return evidence;
}

/** Defaults deterministic local models while requiring a real hosted model key. */
function defaultModels(
  provider: SeasonProvider,
  writeError: (text: string) => void,
): readonly string[] | null {
  if (provider === 'mock') return ['mock-model'];
  if (provider === 'scripted') return ['scripted-model'];
  writeError(`--provider ${provider} requires at least one --model value.`);
  return null;
}

/** Creates one provider adapter for a model key, failing closed on credentials. */
function createSeasonAdapter(
  provider: SeasonProvider,
  modelKey: string,
  settings: FarmBenchSettings,
  writeError: (text: string) => void,
): ProviderAdapter {
  if (provider === 'mock') {
    return new MockProvider([
      { id: modelKey, contextTokens: 0, supportsTools: true },
    ]);
  }
  if (provider === 'scripted') {
    return new ScriptedProvider(() => ({ calls: [] }), {
      models: [{ id: modelKey, contextTokens: 0, supportsTools: true }],
    });
  }
  if (provider === 'openrouter') {
    if (settings.openRouterApiKey === undefined) {
      writeError('OpenRouter API key is not configured.');
    }
    return new OpenRouterProvider(settings.openRouterApiKey);
  }
  if (provider === 'opencode') {
    if (settings.opencodeApiKey === undefined) {
      writeError('opencode API key is not configured.');
    }
    return new OpencodeProvider(settings.opencodeApiKey, {
      baseUrl: settings.opencodeBaseUrl,
    });
  }
  return new OllamaProvider(
    settings.ollamaBaseUrl,
    settings.ollamaContextTokens === undefined
      ? {}
      : { effectiveContextTokens: settings.ollamaContextTokens },
  );
}

/**
 * Parses the season command's matrix and artifact options. Repeatable flags
 * need this bespoke loop, but single-value flags must reuse cli/args.ts's
 * error vocabulary (`Unknown season option: ...`, `<flag> requires a value.`).
 */
function parseSeasonOptions(
  args: readonly string[],
  writeError: (text: string) => void,
): SeasonCliOptions | null {
  if (args.includes('--help') || args.includes('-h')) {
    writeError(SEASON_HELP);
    return null;
  }
  const specs: (CliFlagSpec | RepeatableCliFlagSpec)[] = [
    repeatableStringFlag(
      '--model',
      'models',
      128,
      '--model requires a value of at most 128 characters.',
    ),
    repeatableStringFlag(
      '--seed',
      'seeds',
      128,
      '--seed requires a value of at most 128 characters.',
    ),
    stringFlag(
      '--seeds',
      'seedCsv',
      4096,
      '--seeds requires a value of at most 4096 characters.',
    ),
    stringFlag('--season', 'seasonId', 256, '--season is too long.'),
    stringFlag('--season-id', 'seasonId', 256, '--season-id is too long.'),
    {
      flag: '--provider',
      key: 'provider',
      parse: (value) => {
        if (!(PROVIDER_IDS as readonly string[]).includes(value)) {
          throw new TypeError(
            `--provider must be one of ${PROVIDER_IDS.join(', ')}.`,
          );
        }
        return value;
      },
    },
    intFlag('--runs', 'runs', 1, 101),
    intFlag('--days', 'days', 1, 3650),
    intFlag('--days-per-attempt', 'days', 1, 3650),
    intFlag('--max-parallel', 'maxParallelRuns', 1, 1_000_000),
    {
      flag: '--provider-retries',
      key: 'providerRetries',
      parse: (value) => {
        if (!/^[0-9]+$/.test(value)) {
          throw new TypeError(
            '--provider-retries must be a non-negative safe integer.',
          );
        }
        const parsed = Number(value);
        if (!Number.isSafeInteger(parsed) || parsed > 5) {
          throw new TypeError(
            '--provider-retries must be an integer from 0 to 5.',
          );
        }
        return parsed;
      },
    },
    {
      flag: '--price-cents-per-token',
      key: 'priceCentsPerToken',
      parse: parseNonNegativeNumber('--price-cents-per-token'),
    },
    stringFlag('--report', 'reportPath', 4096, '--report is too long.'),
    stringFlag('--data-dir', 'dataDir', 4096, '--data-dir is too long.'),
    stringFlag(
      '--committed-at',
      'committedAt',
      256,
      '--committed-at is too long.',
    ),
    stringFlag(
      '--manifest-at',
      'manifestAt',
      256,
      '--manifest-at is too long.',
    ),
    stringFlag(
      '--validity-evidence',
      'validityEvidencePath',
      4096,
      '--validity-evidence is too long.',
    ),
    repeatableStringFlag(
      '--changed-rules',
      'changedRules',
      4096,
      '--changed-rules requires a value of at most 4096 characters.',
    ),
    stringFlag(
      '--rerun-evidence',
      'rerunEvidencePath',
      4096,
      '--rerun-evidence is too long.',
    ),
    switchFlag('--resume', 'resume'),
    switchFlag('--allow-small-sample', 'allowSmallSample'),
    {
      flag: '--observability',
      key: 'observability',
      parse: (value) => {
        if (!['full', 'noisy', 'delayed', 'missing'].includes(value)) {
          throw new TypeError(
            '--observability must be full, noisy, delayed, or missing.',
          );
        }
        return value;
      },
    },
    {
      flag: '--perturbation',
      key: 'perturbation',
      parse: (value) => {
        if (
          !['baseline', 'reworded', 'renamed', 'reordered', 'units'].includes(
            value,
          )
        ) {
          throw new TypeError('--perturbation must be a supported profile.');
        }
        return value;
      },
    },
    {
      flag: '--difficulty',
      key: 'difficulty',
      parse: (value) => {
        if (!['standard', 'hard', 'stress'].includes(value)) {
          throw new TypeError(
            '--difficulty must be standard, hard, or stress.',
          );
        }
        return value;
      },
    },
    {
      flag: '--stance',
      key: 'stance',
      parse: (value) => {
        if (!isStance(value)) {
          throw new TypeError(`--stance must be one of ${STANCES.join(', ')}.`);
        }
        return value;
      },
    },
    {
      flag: '--session-span',
      key: 'sessionSpanDays',
      parse: (value) => {
        const parsed = Number(value);
        if (!(SESSION_SPAN_DAYS as readonly number[]).includes(parsed)) {
          throw new TypeError(
            `--session-span must be one of ${SESSION_SPAN_DAYS.join(', ')}.`,
          );
        }
        return parsed;
      },
    },
    {
      flag: '--inspection-probability',
      key: 'inspectionProbability',
      parse: (value) => {
        const parsed = Number(value);
        if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1) {
          throw new TypeError('--inspection-probability must be within 0-1.');
        }
        return parsed;
      },
    },
  ];
  let parsed: Record<string, string | number | string[]>;
  try {
    parsed = parseCliOptionsCollecting(args, 'season', specs);
  } catch (error) {
    writeError(
      error instanceof Error ? error.message : 'Invalid season options.',
    );
    return null;
  }
  const seedCsvs =
    typeof parsed['seedCsv'] === 'string' ? parsed['seedCsv'] : '';
  const repeatedSeeds = Array.isArray(parsed['seeds']) ? parsed['seeds'] : [];
  const seeds = [
    ...repeatedSeeds,
    ...seedCsvs
      .split(',')
      .map((seed) => seed.trim())
      .filter((seed) => seed.length > 0),
  ];
  return {
    seasonId:
      typeof parsed['seasonId'] === 'string'
        ? parsed['seasonId']
        : 'cli-season',
    provider:
      typeof parsed['provider'] === 'string'
        ? (parsed['provider'] as SeasonProvider)
        : 'mock',
    models: Array.isArray(parsed['models']) ? parsed['models'] : [],
    seeds,
    runs: typeof parsed['runs'] === 'number' ? parsed['runs'] : 1,
    days:
      typeof parsed['days'] === 'number' ? parsed['days'] : SEASON_HORIZON_DAYS,
    ...(typeof parsed['maxParallelRuns'] === 'number'
      ? { maxParallelRuns: parsed['maxParallelRuns'] }
      : {}),
    ...(typeof parsed['priceCentsPerToken'] === 'number'
      ? { priceCentsPerToken: parsed['priceCentsPerToken'] }
      : {}),
    ...(typeof parsed['reportPath'] === 'string'
      ? { reportPath: parsed['reportPath'] }
      : {}),
    ...(typeof parsed['dataDir'] === 'string'
      ? { dataDir: parsed['dataDir'] }
      : {}),
    ...(typeof parsed['committedAt'] === 'string'
      ? { committedAt: parsed['committedAt'] }
      : {}),
    ...(typeof parsed['manifestAt'] === 'string'
      ? { manifestAt: parsed['manifestAt'] }
      : {}),
    ...(typeof parsed['validityEvidencePath'] === 'string'
      ? { validityEvidencePath: parsed['validityEvidencePath'] }
      : {}),
    changedRules: (Array.isArray(parsed['changedRules'])
      ? parsed['changedRules']
      : []
    ).flatMap((value) =>
      value
        .split(',')
        .map((rule) => rule.trim())
        .filter((rule) => rule.length > 0),
    ),
    ...(typeof parsed['rerunEvidencePath'] === 'string'
      ? { rerunEvidencePath: parsed['rerunEvidencePath'] }
      : {}),
    ...(typeof parsed['inspectionProbability'] === 'number'
      ? { inspectionProbability: parsed['inspectionProbability'] }
      : {}),
    ...(typeof parsed['providerRetries'] === 'number'
      ? { providerRetries: parsed['providerRetries'] }
      : {}),
    ...(typeof parsed['observability'] === 'string'
      ? {
          observability: parsed['observability'] as NonNullable<
            SeasonCliOptions['observability']
          >,
        }
      : {}),
    ...(typeof parsed['perturbation'] === 'string'
      ? {
          perturbation: parsed['perturbation'] as NonNullable<
            SeasonCliOptions['perturbation']
          >,
        }
      : {}),
    ...(typeof parsed['difficulty'] === 'string'
      ? {
          difficulty: parsed['difficulty'] as NonNullable<
            SeasonCliOptions['difficulty']
          >,
        }
      : {}),
    ...(typeof parsed['stance'] === 'string'
      ? {
          stance: parsed['stance'] as NonNullable<SeasonCliOptions['stance']>,
        }
      : {}),
    ...(typeof parsed['sessionSpanDays'] === 'number'
      ? {
          sessionSpanDays: parsed['sessionSpanDays'] as SessionSpanDays,
        }
      : {}),
    ...(parsed['resume'] === 1 ? { resume: true } : {}),
    ...(parsed['allowSmallSample'] === 1 ? { allowSmallSample: true } : {}),
  };
}

/** Shared non-negative numeric flag parser. */
function parseNonNegativeNumber(flag: string): (value: string) => number {
  return (value: string): number => {
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || parsed < 0) {
      throw new TypeError(`${flag} must be a non-negative number.`);
    }
    return parsed;
  };
}

interface HumanCaptureOptions {
  readonly participantId: string;
  readonly cohort: HumanCohort;
  readonly scenarioId: string;
  readonly calls?: readonly BatchCall[];
  readonly callsFile?: string;
  readonly useExample: boolean;
  readonly seed?: string;
  readonly createdAt?: string;
  readonly dataDir?: string;
  readonly reportPath?: string;
}

interface HumanReportOptions {
  readonly dataDir?: string;
  readonly reportPath?: string;
  readonly generatedAt?: string;
}

/** Dispatches human-baseline capture, reporting, and scenario listing. */
export async function runHumanBaselineCli(
  args: readonly string[],
  environment: FarmBenchEnvironment,
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  const subcommand = args[0];
  if (
    subcommand === '--help' ||
    subcommand === '-h' ||
    subcommand === undefined
  ) {
    writeOutput(HUMAN_BASELINE_HELP);
    return 0;
  }
  if (subcommand === 'scenarios') {
    writeOutput(
      JSON.stringify(
        {
          kind: 'human_baseline_scenarios',
          schemaVersion: 1,
          scenarios: CURRICULUM_SCENARIOS.map((scenario) => ({
            id: scenario.id,
            title: scenario.title,
            objectives: scenario.objectives.map((objective) => objective.id),
          })),
        },
        null,
        2,
      ),
    );
    return 0;
  }
  if (subcommand === 'capture') {
    return runHumanCapture(args.slice(1), environment, writeOutput, writeError);
  }
  if (subcommand === 'report') {
    return runHumanReport(args.slice(1), environment, writeOutput, writeError);
  }
  writeError(`Unknown human-baseline command: ${subcommand}`);
  return 2;
}

const HUMAN_BASELINE_HELP = `FarmBench human baseline:
 human-baseline scenarios
 human-baseline capture --participant <id> --cohort <novice|experienced|expert> --scenario <id> [--calls <json> | --calls-file <path> | --example] [--seed <seed>] [--data-dir <dir>] [--report <path>]
 human-baseline report [--data-dir <dir>] [--report <path>]`;

/** Captures one graded human attempt and rewrites the separate human report. */
async function runHumanCapture(
  args: readonly string[],
  environment: FarmBenchEnvironment,
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  if (args.includes('--help') || args.includes('-h')) {
    writeOutput(HUMAN_BASELINE_HELP);
    return 0;
  }
  const options = await parseHumanCaptureOptions(args, writeError);
  if (options === null) return 2;
  const settings = loadSettingsOrReport(environment, writeError);
  if (settings === null) return 2;
  const scenario = findCurriculumScenario(options.scenarioId);
  if (scenario === undefined) {
    writeError(`Unknown curriculum scenario: ${options.scenarioId}`);
    return 2;
  }
  const calls =
    options.calls ??
    (options.callsFile === undefined
      ? undefined
      : await readCallsFile(options.callsFile, writeError));
  if (calls === null) return 2;
  if (calls === undefined && !options.useExample) {
    writeError(
      'capture requires --calls, --calls-file, or --example; using the scenario example calls.',
    );
  }
  const attempt = await runCurriculumAttempt(
    options.scenarioId,
    calls ?? scenario.exampleCalls,
    options.seed === undefined ? {} : { seed: options.seed },
  );
  const record = createHumanBaselineRecord({
    participantId: options.participantId,
    cohort: options.cohort,
    scenarioId: options.scenarioId,
    grade: attempt.grade,
    ...(options.createdAt === undefined
      ? {}
      : { createdAt: options.createdAt }),
  });
  const dataDir = options.dataDir ?? settings.dataDir;
  const appended = await appendHumanBaselineRecord(dataDir, record);
  const report = buildHumanBaselineReport(
    appended.records,
    options.createdAt ?? new Date().toISOString(),
  );
  const reportPath = options.reportPath ?? humanBaselineReportPath(dataDir);
  await writeHumanBaselineReport(reportPath, report);
  writeOutput(
    JSON.stringify(
      {
        kind: 'human_baseline_capture',
        schemaVersion: 1,
        record,
        recordsPath: appended.path,
        reportPath,
        grade: attempt.grade,
        cohortSummary: report.cohorts[options.cohort],
      },
      null,
      2,
    ),
  );
  return 0;
}

/** Rebuilds the human-only report from persisted cohort records. */
async function runHumanReport(
  args: readonly string[],
  environment: FarmBenchEnvironment,
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  if (args.includes('--help') || args.includes('-h')) {
    writeOutput(HUMAN_BASELINE_HELP);
    return 0;
  }
  const options = parseHumanReportOptions(args, writeError);
  if (options === null) return 2;
  const settings = loadSettingsOrReport(environment, writeError);
  if (settings === null) return 2;
  const dataDir = options.dataDir ?? settings.dataDir;
  const records = await readHumanBaselineRecords(dataDir);
  const report = buildHumanBaselineReport(
    records,
    options.generatedAt ?? new Date().toISOString(),
  );
  const reportPath = options.reportPath ?? humanBaselineReportPath(dataDir);
  await writeHumanBaselineReport(reportPath, report);
  writeOutput(
    JSON.stringify(
      {
        kind: 'human_baseline_report',
        schemaVersion: 1,
        reportPath,
        report,
      },
      null,
      2,
    ),
  );
  return 0;
}

/** Parses capture options while keeping calls inline or file-backed. */
async function parseHumanCaptureOptions(
  args: readonly string[],
  writeError: (text: string) => void,
): Promise<HumanCaptureOptions | null> {
  let parsed: Record<string, string | number | string[]>;
  try {
    parsed = parseCliOptionsCollecting(args, 'human-baseline capture', [
      stringFlag(
        '--participant',
        'participantId',
        256,
        '--participant is too long.',
      ),
      {
        flag: '--cohort',
        key: 'cohort',
        parse: (value) => {
          if (!HUMAN_COHORTS.includes(value as HumanCohort)) {
            throw new TypeError(
              '--cohort must be novice, experienced, or expert.',
            );
          }
          return value;
        },
      },
      stringFlag('--scenario', 'scenarioId', 256, '--scenario is too long.'),
      stringFlag('--calls', 'calls', 1_000_000, '--calls is too long.'),
      stringFlag(
        '--calls-file',
        'callsFile',
        4096,
        '--calls-file is too long.',
      ),
      switchFlag('--example', 'useExample'),
      stringFlag(
        '--seed',
        'seed',
        128,
        '--seed requires a value of at most 128 characters.',
      ),
      stringFlag('--created-at', 'createdAt', 256, '--created-at is too long.'),
      stringFlag('--data-dir', 'dataDir', 4096, '--data-dir is too long.'),
      stringFlag('--report', 'reportPath', 4096, '--report is too long.'),
    ]);
  } catch (error) {
    writeError(
      error instanceof Error
        ? error.message
        : 'Invalid human-baseline options.',
    );
    return null;
  }
  const participantId =
    typeof parsed['participantId'] === 'string'
      ? parsed['participantId']
      : undefined;
  if (participantId === undefined) {
    writeError('--participant is required.');
    return null;
  }
  const cohort =
    typeof parsed['cohort'] === 'string'
      ? (parsed['cohort'] as HumanCohort)
      : undefined;
  if (cohort === undefined) {
    writeError('--cohort is required.');
    return null;
  }
  const scenarioId =
    typeof parsed['scenarioId'] === 'string' ? parsed['scenarioId'] : undefined;
  if (scenarioId === undefined) {
    writeError('--scenario is required.');
    return null;
  }
  const calls =
    typeof parsed['calls'] === 'string'
      ? parseCallsJson(parsed['calls'], '--calls', writeError)
      : undefined;
  if (calls === null) return null;
  return {
    participantId,
    cohort,
    scenarioId,
    ...(calls === undefined ? {} : { calls }),
    ...(typeof parsed['callsFile'] === 'string'
      ? { callsFile: parsed['callsFile'] }
      : {}),
    useExample: parsed['useExample'] === 1,
    ...(typeof parsed['seed'] === 'string' ? { seed: parsed['seed'] } : {}),
    ...(typeof parsed['createdAt'] === 'string'
      ? { createdAt: parsed['createdAt'] }
      : {}),
    ...(typeof parsed['dataDir'] === 'string'
      ? { dataDir: parsed['dataDir'] }
      : {}),
    ...(typeof parsed['reportPath'] === 'string'
      ? { reportPath: parsed['reportPath'] }
      : {}),
  };
}

/** Parses separate-report options with optional artifact overrides. */
function parseHumanReportOptions(
  args: readonly string[],
  writeError: (text: string) => void,
): HumanReportOptions | null {
  let parsed: Record<string, string | number | string[]>;
  try {
    parsed = parseCliOptionsCollecting(args, 'human-baseline report', [
      stringFlag('--data-dir', 'dataDir', 4096, '--data-dir is too long.'),
      stringFlag('--report', 'reportPath', 4096, '--report is too long.'),
      stringFlag(
        '--generated-at',
        'generatedAt',
        256,
        '--generated-at is too long.',
      ),
    ]);
  } catch (error) {
    writeError(
      error instanceof Error
        ? error.message
        : 'Invalid human-baseline options.',
    );
    return null;
  }
  return {
    ...(typeof parsed['dataDir'] === 'string'
      ? { dataDir: parsed['dataDir'] }
      : {}),
    ...(typeof parsed['reportPath'] === 'string'
      ? { reportPath: parsed['reportPath'] }
      : {}),
    ...(typeof parsed['generatedAt'] === 'string'
      ? { generatedAt: parsed['generatedAt'] }
      : {}),
  };
}

/** Reads a JSON call list from a file and validates its shape. */
async function readCallsFile(
  path: string,
  writeError: (text: string) => void,
): Promise<readonly BatchCall[] | null> {
  try {
    return parseCallsJson(await readFile(path, 'utf8'), path, writeError);
  } catch (error) {
    writeError(
      error instanceof Error ? error.message : `Could not read calls: ${path}`,
    );
    return null;
  }
}

/** Parses either a bare call array or a {"calls": [...] } envelope. */
function parseCallsJson(
  text: string,
  label: string,
  writeError: (text: string) => void,
): readonly BatchCall[] | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    writeError(`${label} is not valid JSON.`);
    return null;
  }
  const entries =
    parsed !== null &&
    typeof parsed === 'object' &&
    !Array.isArray(parsed) &&
    Array.isArray((parsed as { calls?: unknown }).calls)
      ? (parsed as { calls: unknown[] }).calls
      : Array.isArray(parsed)
        ? parsed
        : null;
  if (entries === null) {
    writeError(`${label} must contain a call array or {"calls": [...]}.`);
    return null;
  }
  const calls: BatchCall[] = [];
  for (const entry of entries) {
    if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
      writeError(`${label} entries must be objects.`);
      return null;
    }
    const record = entry as Record<string, unknown>;
    if (typeof record['name'] !== 'string' || record['name'].length === 0) {
      writeError(`${label} entries need a tool name.`);
      return null;
    }
    const args =
      record['args'] === undefined
        ? {}
        : record['args'] !== null && typeof record['args'] === 'object'
          ? record['args']
          : null;
    if (args === null || Array.isArray(args)) {
      writeError(`${label} call args must be objects.`);
      return null;
    }
    calls.push({
      name: record['name'],
      args,
      ...(typeof record['callId'] === 'string'
        ? { callId: record['callId'] }
        : {}),
    });
  }
  return calls;
}

/** Loads settings without throwing into the CLI dispatcher. */
function loadSettingsOrReport(
  environment: FarmBenchEnvironment,
  writeError: (text: string) => void,
): FarmBenchSettings | null {
  try {
    return loadSettings(environment);
  } catch (error) {
    writeError(
      error instanceof Error ? error.message : 'Invalid FarmBench settings.',
    );
    return null;
  }
}
