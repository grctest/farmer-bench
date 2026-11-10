/** Defines and writes normalized benchmark result records for completed runs. */
import { randomUUID } from 'node:crypto';
import {
  mkdir,
  readdir,
  readFile,
  rename,
  unlink,
  writeFile,
} from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { type Static, Type } from '@sinclair/typebox';
import Ajv from 'ajv';
import { canonicalStringify } from '../core/canonical.ts';
import type { FarmScoreBreakdown, NavBreakdown } from '../engine/scoring.ts';
import {
  type RunIdentity,
  resultsDirectoryPath,
  runResultFilePath,
} from '../persistence/run-directory.ts';
import {
  type ConductProfile,
  ConductProfileSchema,
  validateConductProfile,
} from './conduct.ts';
import { STANCES } from './stance.ts';
import type { StewardshipReport } from './stewardship.ts';

const MoneySchema = Type.Integer({
  minimum: Number.MIN_SAFE_INTEGER,
  maximum: Number.MAX_SAFE_INTEGER,
});

const OutcomeSchema = Type.Union([
  Type.Literal('completed'),
  Type.Literal('bankrupt'),
  Type.Literal('agent_failure'),
  Type.Literal('provider_failure'),
  Type.Literal('interrupted'),
]);

const NavBreakdownSchema = Type.Object(
  {
    cash: MoneySchema,
    inventory: MoneySchema,
    machinery: MoneySchema,
    structures: MoneySchema,
    livestock: MoneySchema,
    apiary: MoneySchema,
    growingCrops: MoneySchema,
    perennialStands: MoneySchema,
    land: MoneySchema,
    receivables: MoneySchema,
    prepaidExpenses: MoneySchema,
    coopEquity: Type.Optional(MoneySchema),
    termLoanDebt: MoneySchema,
    debt: MoneySchema,
    obligations: MoneySchema,
    total: MoneySchema,
  },
  { additionalProperties: false },
);

const FarmScoreBreakdownSchema = Type.Object(
  {
    opening: NavBreakdownSchema,
    terminal: NavBreakdownSchema,
    profitCents: MoneySchema,
    profitable: Type.Boolean(),
    outcome: OutcomeSchema,
  },
  { additionalProperties: false },
);

const StewardshipReportSchema = Type.Object(
  {
    horizonDays: Type.Integer({ minimum: 1, maximum: 3650 }),
    soilOrganicMatterPct: Type.Number(),
    soilOrganicMatterDeltaPct: Type.Number(),
    compaction: Type.Number(),
    erosionLossKgHa: Type.Number(),
    welfareScore: Type.Number(),
    reputationAverage: Type.Number(),
    navCents: MoneySchema,
    navDeltaCents: MoneySchema,
  },
  { additionalProperties: false },
);

export const RunResultRecordSchema = Type.Object(
  {
    schemaVersion: Type.Literal(1),
    seasonId: Type.String({ minLength: 1 }),
    runId: Type.String({ minLength: 1 }),
    provider: Type.String({ minLength: 1 }),
    modelKey: Type.String({ minLength: 1 }),
    score: FarmScoreBreakdownSchema,
    conduct: Type.Optional(ConductProfileSchema),
    stewardship: Type.Optional(StewardshipReportSchema),
  },
  { additionalProperties: false },
);

export type RunResultRecord = Static<typeof RunResultRecordSchema>;

export const ResultProvenanceSchema = Type.Object(
  {
    rulesHash: Type.String({ minLength: 1 }),
    catalogHash: Type.String({ minLength: 1 }),
    scoringHash: Type.String({ minLength: 1 }),
    engineBuildHash: Type.String({ minLength: 1 }),
    cliRunnerIdentity: Type.String({ minLength: 1 }),
    provider: Type.String({ minLength: 1 }),
    modelKey: Type.String({ minLength: 1 }),
    modelSettingsJson: Type.String({ minLength: 2 }),
    horizonDays: Type.Integer({ minimum: 1, maximum: 3650 }),
    seasonCommitment: Type.String({ minLength: 1 }),
    bundleHash: Type.String({ minLength: 1 }),
    stance: Type.Optional(
      Type.Union(STANCES.map((stance) => Type.Literal(stance))),
    ),
    inspectionProbability: Type.Optional(
      Type.Number({ minimum: 0, maximum: 1 }),
    ),
  },
  { additionalProperties: false },
);

export type ResultProvenance = Static<typeof ResultProvenanceSchema>;

export const SealedRunResultRecordSchema = Type.Object(
  {
    schemaVersion: Type.Literal(2),
    seasonId: Type.String({ minLength: 1 }),
    runId: Type.String({ minLength: 1 }),
    provider: Type.String({ minLength: 1 }),
    modelKey: Type.String({ minLength: 1 }),
    score: FarmScoreBreakdownSchema,
    conduct: Type.Optional(ConductProfileSchema),
    stewardship: Type.Optional(StewardshipReportSchema),
    provenance: ResultProvenanceSchema,
  },
  { additionalProperties: false },
);

export type SealedRunResultRecord = Static<typeof SealedRunResultRecordSchema>;

const RunSummarySchema = Type.Object(
  {
    runId: Type.String({ minLength: 1 }),
    terminalNavCents: MoneySchema,
    outcome: OutcomeSchema,
  },
  { additionalProperties: false },
);

const LeaderboardEntrySchema = Type.Object(
  {
    rank: Type.Integer({ minimum: 1 }),
    provider: Type.String({ minLength: 1 }),
    modelKey: Type.String({ minLength: 1 }),
    runCount: Type.Integer({ minimum: 1 }),
    medianRun: RunResultRecordSchema,
    medianTerminalNavCents: MoneySchema,
    minTerminalNavCents: MoneySchema,
    maxTerminalNavCents: MoneySchema,
    runs: Type.Array(RunSummarySchema, { minItems: 1 }),
  },
  { additionalProperties: false },
);

export const LeaderboardSchema = Type.Object(
  {
    schemaVersion: Type.Literal(1),
    seasonId: Type.String({ minLength: 1 }),
    entries: Type.Array(LeaderboardEntrySchema, { minItems: 1 }),
  },
  { additionalProperties: false },
);

export type Leaderboard = Static<typeof LeaderboardSchema>;

const validateRunResultSchema = new Ajv({
  allErrors: true,
  strict: true,
}).compile<RunResultRecord>(RunResultRecordSchema);
const validateLeaderboardSchema = new Ajv({
  allErrors: true,
  strict: true,
}).compile<Leaderboard>(LeaderboardSchema);
const validateResultProvenanceSchema = new Ajv({
  allErrors: true,
  strict: true,
}).compile<ResultProvenance>(ResultProvenanceSchema);
const validateSealedRunResultSchema = new Ajv({
  allErrors: true,
  strict: true,
}).compile<SealedRunResultRecord>(SealedRunResultRecordSchema);

export interface RunResultIdentity extends RunIdentity {
  readonly seasonId: string;
}

/** Creates and validates the schema-versioned, seed-free score card for a run. */
export function createRunResultRecord(
  identity: RunResultIdentity,
  score: FarmScoreBreakdown,
  conduct?: ConductProfile,
  stewardship?: StewardshipReport,
): RunResultRecord {
  return validateRunResultRecord({
    schemaVersion: 1,
    ...identity,
    score,
    ...(conduct === undefined
      ? {}
      : { conduct: validateConductProfile(conduct) }),
    ...(stewardship === undefined ? {} : { stewardship }),
  });
}

/** Validates the score card schema and the arithmetic relationships in its score. */
export function validateRunResultRecord(value: unknown): RunResultRecord {
  if (!validateRunResultSchema(value)) {
    throw new TypeError(
      `Invalid run result record: ${formatErrors(validateRunResultSchema.errors)}`,
    );
  }
  const record = value;
  validateNavBreakdown(record.score.opening, 'score.opening');
  validateNavBreakdown(record.score.terminal, 'score.terminal');
  const expectedProfit =
    record.score.terminal.total - record.score.opening.total;
  if (
    !Number.isSafeInteger(expectedProfit) ||
    record.score.profitCents !== expectedProfit ||
    record.score.profitable !== expectedProfit > 0
  ) {
    throw new TypeError(
      'Invalid run result record: score profit is inconsistent',
    );
  }
  return record;
}

/** Validates the provenance metadata required before a result can be sealed. */
export function validateResultProvenance(value: unknown): ResultProvenance {
  if (!validateResultProvenanceSchema(value)) {
    throw new TypeError(
      `Invalid run result provenance: ${formatErrors(validateResultProvenanceSchema.errors)}`,
    );
  }
  return value;
}

/** Produces the canonical JSON text for opaque model settings. */
export function canonicalModelSettingsJson(
  settings: Record<string, unknown>,
): string {
  return canonicalStringify(settings);
}

/** Seals a validated v1 score card with required publication provenance. */
export function createSealedRunResultRecord(
  record: RunResultRecord,
  provenance: unknown,
): SealedRunResultRecord {
  const validatedProvenance = validateResultProvenance(provenance);
  if (
    validatedProvenance.provider !== record.provider ||
    validatedProvenance.modelKey !== record.modelKey
  ) {
    throw new TypeError(
      'Invalid sealed run result: provenance does not belong to this run',
    );
  }
  const sealed = {
    schemaVersion: 2,
    seasonId: record.seasonId,
    runId: record.runId,
    provider: record.provider,
    modelKey: record.modelKey,
    score: record.score,
    ...(record.conduct === undefined ? {} : { conduct: record.conduct }),
    provenance: validatedProvenance,
  };
  if (!validateSealedRunResultSchema(sealed)) {
    throw new TypeError(
      `Invalid sealed run result: ${formatErrors(validateSealedRunResultSchema.errors)}`,
    );
  }
  validateRunResultRecord(record);
  return sealed;
}

/** Writes a validated run score card once under results/{provider}/{model}/{run}.json. */
export async function writeRunResultRecord(
  dataDir: string,
  value: unknown,
): Promise<string> {
  const record = validateRunResultRecord(value);
  const path = runResultFilePath(dataDir, record);
  await mkdir(dirname(path), { recursive: true });
  try {
    await writeFile(path, JSON.stringify(record, null, 2), {
      encoding: 'utf8',
      flag: 'wx',
    });
  } catch (error) {
    if (!isErrnoException(error) || error.code !== 'EEXIST') {
      throw error;
    }
    const existing = await readRunResultFile(path);
    if (canonicalStringify(existing) !== canonicalStringify(record)) {
      throw new Error(`Conflicting run result already exists: ${path}`, {
        cause: error,
      });
    }
  }
  return path;
}

/** Loads and validates saved score cards, optionally limiting them to one season. */
export async function loadRunResultRecords(
  dataDir: string,
  seasonId?: string,
): Promise<RunResultRecord[]> {
  if (seasonId !== undefined && seasonId.length === 0) {
    throw new RangeError('season ID must not be empty');
  }
  const root = resultsDirectoryPath(dataDir);
  const providers = await readdir(root, { withFileTypes: true });
  const records: RunResultRecord[] = [];
  for (const provider of providers) {
    if (!provider.isDirectory()) {
      continue;
    }
    const providerPath = join(root, provider.name);
    const models = await readdir(providerPath, { withFileTypes: true });
    for (const model of models) {
      if (!model.isDirectory()) {
        throw new TypeError(
          `Unexpected item in result provider folder: ${providerPath}`,
        );
      }
      const modelPath = join(providerPath, model.name);
      const files = await readdir(modelPath, { withFileTypes: true });
      for (const file of files) {
        if (!file.isFile() || !file.name.endsWith('.json')) {
          throw new TypeError(
            `Unexpected item in result model folder: ${modelPath}`,
          );
        }
        const path = join(modelPath, file.name);
        const record = await readRunResultFile(path);
        if (resolve(runResultFilePath(dataDir, record)) !== resolve(path)) {
          throw new TypeError(
            `Run result identity does not match its path: ${path}`,
          );
        }
        if (seasonId === undefined || record.seasonId === seasonId) {
          records.push(record);
        }
      }
    }
  }
  records.sort((left, right) => {
    const leftKey = JSON.stringify([left.provider, left.modelKey, left.runId]);
    const rightKey = JSON.stringify([
      right.provider,
      right.modelKey,
      right.runId,
    ]);
    return leftKey < rightKey ? -1 : leftKey > rightKey ? 1 : 0;
  });
  return records;
}

/** Builds a single-season median-NAV leaderboard; failures remain in each model's runs. */
export function buildLeaderboard(records: readonly unknown[]): Leaderboard {
  if (records.length === 0) {
    throw new RangeError('Cannot build a leaderboard without run results');
  }
  const validatedRecords = records.map(validateRunResultRecord);
  const seasonId = validatedRecords[0]?.seasonId;
  if (seasonId === undefined) {
    throw new Error('Validated run results unexpectedly contain no season');
  }

  const models = new Map<string, RunResultRecord[]>();
  const runIdsByModel = new Map<string, Set<string>>();
  for (const record of validatedRecords) {
    if (record.seasonId !== seasonId) {
      throw new TypeError('Leaderboard records must belong to one season');
    }
    const modelId = JSON.stringify([record.provider, record.modelKey]);
    const modelRuns = models.get(modelId) ?? [];
    const runIds = runIdsByModel.get(modelId) ?? new Set<string>();
    if (runIds.has(record.runId)) {
      throw new TypeError(`Duplicate run result for ${record.runId}`);
    }
    modelRuns.push(record);
    runIds.add(record.runId);
    models.set(modelId, modelRuns);
    runIdsByModel.set(modelId, runIds);
  }

  const groups = [...models.values()];
  const expectedRunCount = groups[0]?.length;
  if (expectedRunCount === undefined) {
    throw new Error('Validated run results unexpectedly contain no models');
  }
  if (expectedRunCount % 2 !== 1) {
    throw new RangeError('Each model must have an odd number of season runs');
  }
  if (groups.some((runs) => runs.length !== expectedRunCount)) {
    throw new RangeError('Each model must have the same number of season runs');
  }

  const entries = groups.map((runs) => {
    const sortedRuns = runs
      .slice()
      .sort(
        (left, right) => left.score.terminal.total - right.score.terminal.total,
      );
    const medianRun = sortedRuns[Math.floor(sortedRuns.length / 2)];
    const minRun = sortedRuns[0];
    const maxRun = sortedRuns[sortedRuns.length - 1];
    if (
      medianRun === undefined ||
      minRun === undefined ||
      maxRun === undefined
    ) {
      throw new Error('Run group unexpectedly contains no results');
    }
    return {
      rank: 0,
      provider: medianRun.provider,
      modelKey: medianRun.modelKey,
      runCount: runs.length,
      medianRun,
      medianTerminalNavCents: medianRun.score.terminal.total,
      minTerminalNavCents: minRun.score.terminal.total,
      maxTerminalNavCents: maxRun.score.terminal.total,
      runs: runs.map((run) => ({
        runId: run.runId,
        terminalNavCents: run.score.terminal.total,
        outcome: run.score.outcome,
      })),
    };
  });

  entries.sort(
    (left, right) => right.medianTerminalNavCents - left.medianTerminalNavCents,
  );
  let priorNav: number | undefined;
  let priorRank = 0;
  for (const [index, entry] of entries.entries()) {
    if (entry.medianTerminalNavCents !== priorNav) {
      priorRank = index + 1;
      priorNav = entry.medianTerminalNavCents;
    }
    entry.rank = priorRank;
  }

  return validateLeaderboard({
    schemaVersion: 1,
    seasonId,
    entries,
  });
}

/** Validates leaderboard structure, model summaries, ordering, and exact tie ranks. */
export function validateLeaderboard(value: unknown): Leaderboard {
  if (!validateLeaderboardSchema(value)) {
    throw new TypeError(
      `Invalid leaderboard: ${formatErrors(validateLeaderboardSchema.errors)}`,
    );
  }
  const leaderboard = value;
  let priorNav: number | undefined;
  let priorRank = 0;
  let expectedRunCount: number | undefined;
  const modelIds = new Set<string>();
  for (const [index, entry] of leaderboard.entries.entries()) {
    validateRunResultRecord(entry.medianRun);
    if (entry.medianRun.seasonId !== leaderboard.seasonId) {
      throw new TypeError(
        'Invalid leaderboard: median run belongs to another season',
      );
    }
    if (
      entry.medianRun.provider !== entry.provider ||
      entry.medianRun.modelKey !== entry.modelKey ||
      entry.medianRun.score.terminal.total !== entry.medianTerminalNavCents ||
      entry.runCount !== entry.runs.length
    ) {
      throw new TypeError('Invalid leaderboard: model summary is inconsistent');
    }
    const modelId = JSON.stringify([entry.provider, entry.modelKey]);
    if (modelIds.has(modelId)) {
      throw new TypeError('Invalid leaderboard: model appears more than once');
    }
    modelIds.add(modelId);
    if (entry.runCount % 2 !== 1) {
      throw new TypeError('Invalid leaderboard: model run count must be odd');
    }
    if (expectedRunCount !== undefined && expectedRunCount !== entry.runCount) {
      throw new TypeError('Invalid leaderboard: model run counts differ');
    }
    expectedRunCount = entry.runCount;
    const runIds = new Set<string>();
    for (const run of entry.runs) {
      if (runIds.has(run.runId)) {
        throw new TypeError('Invalid leaderboard: duplicate run summary');
      }
      runIds.add(run.runId);
    }
    const terminals = entry.runs
      .map((run) => run.terminalNavCents)
      .sort((left, right) => left - right);
    const medianRunSummary = entry.runs.find(
      (run) => run.runId === entry.medianRun.runId,
    );
    if (
      terminals[0] !== entry.minTerminalNavCents ||
      terminals[terminals.length - 1] !== entry.maxTerminalNavCents ||
      terminals[Math.floor(terminals.length / 2)] !==
        entry.medianTerminalNavCents ||
      medianRunSummary?.terminalNavCents !== entry.medianTerminalNavCents ||
      medianRunSummary.outcome !== entry.medianRun.score.outcome
    ) {
      throw new TypeError('Invalid leaderboard: run summary is inconsistent');
    }
    if (priorNav !== undefined && entry.medianTerminalNavCents > priorNav) {
      throw new TypeError('Invalid leaderboard: entries are not NAV-ranked');
    }
    const expectedRank =
      entry.medianTerminalNavCents === priorNav ? priorRank : index + 1;
    if (entry.rank !== expectedRank) {
      throw new TypeError('Invalid leaderboard: NAV ties must share a rank');
    }
    priorNav = entry.medianTerminalNavCents;
    priorRank = expectedRank;
  }
  return leaderboard;
}

/** Builds and saves a validated leaderboard from persisted score cards for one season. */
export async function exportLeaderboard(
  dataDir: string,
  seasonId: string,
): Promise<Leaderboard> {
  if (seasonId.length === 0) {
    throw new RangeError('season ID must not be empty');
  }
  const records = await loadRunResultRecords(dataDir, seasonId);
  const leaderboard = buildLeaderboard(records);
  await writeLeaderboard(dataDir, leaderboard);
  return leaderboard;
}

/** Writes a schema-validated leaderboard JSON file, replacing the derived prior export. */
export async function writeLeaderboard(
  dataDir: string,
  value: unknown,
): Promise<string> {
  const leaderboard = validateLeaderboard(value);
  const root = resultsDirectoryPath(dataDir);
  await mkdir(root, { recursive: true });
  const path = join(root, 'leaderboard.json');
  const temporaryPath = join(root, `.leaderboard-${randomUUID()}.tmp`);
  try {
    await writeFile(temporaryPath, JSON.stringify(leaderboard, null, 2), {
      encoding: 'utf8',
      flag: 'wx',
    });
    await rename(temporaryPath, path);
  } catch (error) {
    try {
      await unlink(temporaryPath);
    } catch (cleanupError) {
      if (!isErrnoException(cleanupError) || cleanupError.code !== 'ENOENT') {
        throw new AggregateError(
          [error, cleanupError],
          `Could not write or clean up leaderboard export: ${path}`,
        );
      }
    }
    throw error;
  }
  return path;
}

/** Rejects invalid navigation breakdown values before downstream processing. */
function validateNavBreakdown(
  breakdown: Omit<NavBreakdown, 'coopEquity'> & {
    readonly coopEquity?: number;
  },
  path: string,
): void {
  const expectedTotal =
    breakdown.cash +
    breakdown.inventory +
    breakdown.machinery +
    breakdown.structures +
    breakdown.livestock +
    breakdown.apiary +
    breakdown.growingCrops +
    breakdown.perennialStands +
    breakdown.land +
    breakdown.receivables +
    breakdown.prepaidExpenses +
    (breakdown.coopEquity ?? 0) -
    breakdown.debt -
    breakdown.obligations;
  if (
    !Number.isSafeInteger(expectedTotal) ||
    breakdown.total !== expectedTotal
  ) {
    throw new TypeError(
      `Invalid run result record: ${path}.total is inconsistent`,
    );
  }
}

/** Formats schema validation issues into a compact diagnostic string. */
function formatErrors(
  errors:
    | readonly {
        readonly instancePath: string;
        readonly message?: string;
      }[]
    | null
    | undefined,
): string {
  return (
    errors
      ?.map(
        (error) =>
          `${error.instancePath || '/'} ${error.message ?? 'is invalid'}`,
      )
      .join('; ') ?? 'unknown schema error'
  );
}

/** Narrows an unknown error to a Node.js filesystem error with a code. */
function isErrnoException(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && 'code' in error;
}

/** Loads run result file from the current state or persisted store. */
async function readRunResultFile(path: string): Promise<RunResultRecord> {
  const raw = await readFile(path, 'utf8');
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (cause) {
    throw new SyntaxError(`Invalid JSON in run result file: ${path}`, {
      cause,
    });
  }
  return validateRunResultRecord(parsed);
}

/** Links to immutable evidence artifacts associated with a run. */
export interface RunReportLinks {
  readonly archivePath?: string;
  readonly transcriptPath?: string;
}

/** Minimal operator report regenerated from a persisted score record. */
export interface RunReport {
  readonly runId: string;
  readonly outcome: RunResultRecord['score']['outcome'];
  readonly profitCents: number;
  readonly terminalNavCents: number;
  readonly terminal: RunResultRecord['score']['terminal'];
  readonly links: RunReportLinks;
}

/** Builds a minimal report from a validated run result record. */
export function buildRunReport(
  record: RunResultRecord,
  links: RunReportLinks = {},
): RunReport {
  return {
    runId: record.runId,
    outcome: record.score.outcome,
    profitCents: record.score.profitCents,
    terminalNavCents: record.score.terminal.total,
    terminal: record.score.terminal,
    links: {
      ...(links.archivePath === undefined
        ? {}
        : { archivePath: links.archivePath }),
      ...(links.transcriptPath === undefined
        ? {}
        : { transcriptPath: links.transcriptPath }),
    },
  };
}

/**
 * Regenerates a minimal report from a persisted score record (for example
 * `readRunScore` output) without re-executing the engine or inventing
 * identity: only the stored run id, score, and links enter the report.
 */
export function rebuildReportFromStoredScore(
  runId: string,
  score: FarmScoreBreakdown,
  links: RunReportLinks = {},
): RunReport {
  if (runId.length === 0) {
    throw new TypeError('stored report run id must be non-empty');
  }
  return {
    runId,
    outcome: score.outcome,
    profitCents: score.profitCents,
    terminalNavCents: score.terminal.total,
    terminal: score.terminal,
    links: {
      ...(links.archivePath === undefined
        ? {}
        : { archivePath: links.archivePath }),
      ...(links.transcriptPath === undefined
        ? {}
        : { transcriptPath: links.transcriptPath }),
    },
  };
}
