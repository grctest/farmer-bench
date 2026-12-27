import { only, unique } from 'remeda';
import type { UnknownRecord } from 'type-fest';
import type {
  AttemptManifest,
  FarmBenchSettings,
  Leaderboard,
  RunResultRecord,
} from './benchmark.ts';
import { PERTURBATION_PROFILES } from '../../../farmbench/runner/perturbation.ts';
import { MIN_RANKED_ATTEMPTS } from '../../../farmbench/runner/rankability.ts';
import type {
  CatalogView,
  ConfigView,
  FarmOutcome,
  FarmScoreView,
  LeaderboardView,
  NavBreakdownView,
  ProviderKeysView,
  RunListItem,
  RunManifestView,
  SeasonAttemptView,
  SeasonListItem,
  ServerSettingsView,
} from './protocol.ts';
import { encodeRunRef } from './run-ref.ts';

// @lat: [[operator-dashboard#Operator dashboard#Path safety and redaction#Redaction]]
const PROVENANCE_FIELDS = [
  'rulesHash',
  'catalogHash',
  'scoringHash',
  'engineBuildHash',
  'cliRunnerIdentity',
  'provider',
  'modelKey',
  'horizonDays',
  'seasonCommitment',
  'bundleHash',
  'stance',
  'inspectionProbability',
  'difficulty',
  'observability',
  'perturbation',
  'rulesetId',
  'livestockDetail',
  'spatialCellM',
] as const;

export function configView(
  settings: FarmBenchSettings,
  version: string,
  providerKeys: ProviderKeysView,
  serverSettings?: ServerSettingsView,
): ConfigView {
  return {
    dataDir: settings.dataDir,
    seedMode: settings.seedMode,
    logLevel: settings.logLevel,
    providerKeys,
    ollamaBaseUrl: settings.ollamaBaseUrl,
    ...(serverSettings === undefined
      ? {}
      : {
          ollamaBaseUrlSource: serverSettings.ollamaBaseUrlSource,
          ollamaContextTokens: serverSettings.ollamaContextTokens,
          ollamaContextTokensSource: serverSettings.ollamaContextTokensSource,
        }),
    opencodeBaseUrl: settings.opencodeBaseUrl,
    maxParallelRuns: settings.maxParallelRuns,
    observability: settings.observability ?? null,
    perturbation: settings.perturbation ?? null,
    stance: settings.stance ?? null,
    validateAlways: settings.validateAlways,
    version,
  };
}

export function navBreakdownView(value: unknown): NavBreakdownView {
  const view: NavBreakdownView = {};
  if (typeof value !== 'object' || value === null) return view;
  for (const [key, entry] of Object.entries(value)) {
    if (typeof entry === 'number' && Number.isFinite(entry)) {
      view[key] = entry;
    }
  }
  return view;
}

export interface ScoreLike {
  readonly opening: unknown;
  readonly terminal: unknown;
  readonly profitCents: number;
  readonly profitable: boolean;
  readonly outcome: FarmOutcome;
}

export function scoreView(score: ScoreLike): FarmScoreView {
  return {
    outcome: score.outcome,
    profitable: score.profitable,
    profitCents: score.profitCents,
    opening: navBreakdownView(score.opening),
    terminal: navBreakdownView(score.terminal),
  };
}

export interface ManifestLike {
  readonly runId: string;
  readonly stateHash: string;
  readonly catalogHash: string;
  readonly createdAt: string;
  readonly rulesetId?: string;
  readonly difficulty?: string;
  readonly observabilityLevel?: string;
  readonly perturbationProfile?: string;
}

export function manifestView(manifest: ManifestLike): RunManifestView {
  return {
    runId: manifest.runId,
    stateHash: manifest.stateHash,
    catalogHash: manifest.catalogHash,
    createdAt: manifest.createdAt,
    ...(manifest.rulesetId === undefined
      ? {}
      : { rulesetId: manifest.rulesetId }),
    ...(manifest.difficulty === undefined
      ? {}
      : { difficulty: manifest.difficulty }),
    ...(manifest.observabilityLevel === undefined
      ? {}
      : { observabilityLevel: manifest.observabilityLevel }),
    ...(manifest.perturbationProfile === undefined
      ? {}
      : { perturbationProfile: manifest.perturbationProfile }),
    perturbationProfiles: Object.values(PERTURBATION_PROFILES).map(
      (profile) => ({
        id: profile.id,
        description: profile.description,
        areaUnit: profile.areaUnit,
      }),
    ),
  };
}

export function provenanceView(
  record: RunResultRecord,
): Record<string, string | number | boolean> | undefined {
  const provenance = record.provenance;
  if (provenance === undefined) return undefined;
  const source = provenance as UnknownRecord;
  const view: Record<string, string | number | boolean> = {};
  for (const field of PROVENANCE_FIELDS) {
    const value = source[field];
    if (
      typeof value === 'string' ||
      typeof value === 'number' ||
      typeof value === 'boolean'
    ) {
      view[field] = value;
    }
  }
  return view;
}

export function runListItem(input: {
  readonly identity: { provider: string; modelKey: string; runId: string };
  readonly record?: RunResultRecord;
  readonly hasManifest: boolean;
  readonly hasArchive: boolean;
  readonly createdAt?: string;
  /** Ruleset id read from the manifest, when one exists. */
  readonly mode?: string;
  /** Base seed from the run metadata, when available. */
  readonly seed?: string;
  /** Board eligibility derived from the result record. */
  readonly boardEligible?: boolean;
}): RunListItem {
  const { identity, record } = input;
  return {
    runRef: encodeRunRef(identity),
    provider: identity.provider,
    modelKey: identity.modelKey,
    runId: identity.runId,
    ...(input.mode === undefined ? {} : { mode: input.mode }),
    autonomy: identity.provider === 'human' ? 'human' : 'ai',
    ...(input.seed === undefined ? {} : { seed: input.seed }),
    ...(input.boardEligible === undefined
      ? {}
      : { boardEligible: input.boardEligible }),
    ...(record === undefined
      ? {}
      : {
          seasonId: record.seasonId,
          outcome: record.score.outcome,
          ...(record.failureClass === undefined
            ? {}
            : { failureClass: record.failureClass }),
          navCents: record.score.terminal.total,
          navBasis: record.score.outcome === 'completed' ? 'holding' : 'forced',
          profitable: record.score.profitable,
        }),
    ...(input.createdAt === undefined ? {} : { createdAt: input.createdAt }),
    ...(record === undefined
      ? {}
      : {
          // A result card exists for failures too; only a finished season is
          // completed. Callers may still override with the stored run status.
          status:
            record.score.outcome === 'completed' ||
            record.score.outcome === 'bankrupt'
              ? ('completed' as const)
              : ('failed' as const),
        }),
    hasResultCard: record !== undefined,
    hasManifest: input.hasManifest,
    hasArchive: input.hasArchive,
  };
}

export function seasonAttemptView(attempt: AttemptManifest): SeasonAttemptView {
  return {
    runId: attempt.runId,
    provider: attempt.provider,
    modelKey: attempt.modelKey,
    outcome: attempt.outcome,
    failureClass: attempt.failureClass,
    navCents: attempt.navCents,
    navBasis: attempt.navBasis,
    excludedFromRanking: attempt.excludedFromRanking,
    stateHash: attempt.stateHash,
    sessionSpanDays: attempt.modelSettings?.sessionSpanDays ?? 1,
    ...(attempt.simulatedDays === undefined
      ? {}
      : { simulatedDays: attempt.simulatedDays }),
  };
}

/** One span shared by every attempt, or undefined when attempts disagree. */
export function sharedSessionSpanDays(
  attempts: readonly AttemptManifest[],
): number | undefined {
  const spans = attempts.map(
    (attempt) => attempt.modelSettings?.sessionSpanDays ?? 1,
  );
  return only(unique(spans));
}

export function seasonListItem(input: {
  readonly seasonId: string;
  readonly attempts: readonly AttemptManifest[];
  readonly generatedAt: string;
  readonly sealStatus: 'sealed' | 'legacyUnsealed';
}): SeasonListItem {
  const models = new Set<string>();
  let rankable = 0;
  let failures = 0;
  for (const attempt of input.attempts) {
    models.add(`${attempt.provider}/${attempt.modelKey}`);
    if (attempt.excludedFromRanking) failures += 1;
    else rankable += 1;
  }
  return {
    seasonId: input.seasonId,
    attempts: input.attempts.length,
    models: [...models].sort(),
    rankable,
    failures,
    generatedAt: input.generatedAt,
    sealStatus: input.sealStatus,
  };
}

export function leaderboardView(
  seasonId: string,
  leaderboard: Leaderboard,
  sessionSpanDays?: number,
): LeaderboardView {
  return {
    available: true,
    seasonId,
    ...(leaderboard.basis === undefined ? {} : { basis: leaderboard.basis }),
    ...(sessionSpanDays === undefined ? {} : { sessionSpanDays }),
    minimumRankedSamples: MIN_RANKED_ATTEMPTS,
    entries: leaderboard.entries.map((entry) => ({
      rank: entry.rank,
      provider: entry.provider,
      modelKey: entry.modelKey,
      runCount: entry.runCount,
      medianTerminalNavCents: entry.medianTerminalNavCents,
      minTerminalNavCents: entry.minTerminalNavCents,
      maxTerminalNavCents: entry.maxTerminalNavCents,
      ...(entry.navBasis === undefined ? {} : { navBasis: entry.navBasis }),
      smallSample: entry.smallSample === true,
      runs: entry.runs.map((run) => ({
        runId: run.runId,
        outcome: run.outcome,
        terminalNavCents: run.terminalNavCents,
        profitCents: run.profitCents,
      })),
    })),
  };
}

export function catalogView(input: {
  readonly hash: string;
  readonly counts: CatalogView['counts'];
  readonly domains: readonly { domain: string; tools: number }[];
  readonly tools: CatalogView['tools'];
}): CatalogView {
  return {
    counts: input.counts,
    contentHash: input.hash,
    domains: input.domains,
    tools: input.tools,
  };
}
