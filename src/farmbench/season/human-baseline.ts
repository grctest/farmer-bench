/** Runs auto-graded curriculum scenarios and reports human cohorts separately. */
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { createRun } from '../engine/facade.ts';
import {
  computeNav,
  withNpcCapacityAdjustmentForState,
} from '../engine/scoring.ts';
import type { FarmState } from '../engine/state/types.ts';
import {
  humanBaselineRecordsPath,
  isHumanBaselineRecord,
} from '../persistence/human-baseline-store.ts';
import { decodeJsonArtifact } from '../persistence/persisted-json.ts';
import {
  type BatchCall,
  createSession,
  invokeBatch,
  type ToolEnvelope,
  type ToolSession,
} from '../runner/dispatcher.ts';
import { isRankable } from '../runner/rankability.ts';
import type { RunResultRecord } from '../runner/results.ts';

export {
  humanBaselineRecordsPath,
  readHumanBaselineRecordsSync,
} from '../persistence/human-baseline-store.ts';

/** Named human cohort variant used across human baseline. */
export type HumanCohort = 'novice' | 'experienced' | 'expert';

// @lat: [[season-workflows#Season workflows#Pilots and human baselines]]
/** Shared human cohorts constant used across human baseline calculations. */
export const HUMAN_COHORTS: readonly HumanCohort[] = [
  'novice',
  'experienced',
  'expert',
];

/** Structured human baseline record exchanged between human baseline callers. */
export interface HumanBaselineRecord {
  readonly schemaVersion: 1;
  readonly kind: 'human_baseline';
  readonly participantId: string;
  readonly cohort: HumanCohort;
  readonly scenarioId: string;
  readonly scorePct: number;
  readonly passed: boolean;
  readonly terminalNavCents: number;
  readonly createdAt: string;
}

/** Structured curriculum objective context exchanged between human baseline callers. */
export interface CurriculumObjectiveContext {
  readonly session: ToolSession;
  readonly calls: readonly BatchCall[];
  readonly results: readonly ToolEnvelope[];
}

/** Structured curriculum objective exchanged between human baseline callers. */
export interface CurriculumObjective {
  readonly id: string;
  readonly description: string;
  readonly met: (context: CurriculumObjectiveContext) => boolean;
}

/** Structured curriculum scenario exchanged between human baseline callers. */
export interface CurriculumScenario {
  readonly id: string;
  readonly title: string;
  readonly instructions: readonly string[];
  readonly exampleCalls: readonly BatchCall[];
  readonly objectives: readonly CurriculumObjective[];
}

/** Structured curriculum objective result exchanged between human baseline callers. */
export interface CurriculumObjectiveResult {
  readonly id: string;
  readonly description: string;
  readonly met: boolean;
}

/** Structured curriculum grade exchanged between human baseline callers. */
export interface CurriculumGrade {
  readonly scenarioId: string;
  readonly passed: boolean;
  readonly scorePct: number;
  readonly objectives: readonly CurriculumObjectiveResult[];
  readonly successfulCalls: number;
  readonly failedCalls: number;
  readonly terminalNavCents: number;
}

/** Has plant work order. */
function hasPlantWorkOrder(state: FarmState): boolean {
  return state.workOrders.some(
    (order) =>
      order.effectData !== undefined && order.effectData.kind === 'plant_crop',
  );
}

/** Has harvest work order. */
function hasHarvestWorkOrder(state: FarmState): boolean {
  return state.workOrders.some(
    (order) =>
      order.operation === 'harvest' ||
      (order.effectData !== undefined &&
        order.effectData.kind === 'harvest_crop'),
  );
}

/** Short guided scenarios with objective predicates over the resulting state. */
export const CURRICULUM_SCENARIOS: readonly CurriculumScenario[] = [
  {
    id: 'read-the-farm',
    title: 'Read the farm briefing',
    instructions: [
      'Open the current observation, fields and financial report.',
      'Do not make any irreversible decision yet.',
    ],
    exampleCalls: [
      { name: 'get_observation', args: {} },
      { name: 'get_fields', args: {} },
      { name: 'get_financial_report', args: {} },
    ],
    objectives: [
      {
        id: 'observed',
        description: 'Read the full observation',
        met: ({ calls, results }) =>
          calls.some((call) => call.name === 'get_observation') &&
          results.some((result) => result.ok),
      },
      {
        id: 'field-awareness',
        description: 'Inspect at least one field',
        met: ({ session }) => session.run.state.fields.length > 0,
      },
    ],
  },
  {
    id: 'plant-a-field',
    title: 'Plant a field',
    instructions: [
      'Review the fields and available machinery, then create a planting order.',
      'Cover mix is a low-cost practice crop for this tutorial.',
    ],
    exampleCalls: [
      { name: 'get_fields', args: {} },
      { name: 'get_machinery_status', args: {} },
      {
        name: 'plant_field',
        args: {
          field_id: 'F-001',
          crop: 'cover_mix',
          seed_units: 3000,
          operator: 'W-owner',
        },
      },
    ],
    objectives: [
      {
        id: 'planting-order',
        description: 'Create a planting work order',
        met: ({ session }) => hasPlantWorkOrder(session.run.state),
      },
    ],
  },
  {
    id: 'price-a-contract',
    title: 'Price a forward contract',
    instructions: [
      'Review market offers before committing.',
      'Sign one engine-priced forward contract for a listed crop.',
    ],
    exampleCalls: [
      { name: 'get_market_offers', args: {} },
      {
        name: 'sign_marketing_contract',
        args: {
          type: 'forward',
          crop: 'corn',
          qty: 5,
          buyer: 'spot_elevator',
          deliveryDay: 30,
        },
      },
    ],
    objectives: [
      {
        id: 'contract-signed',
        description: 'Hold at least one open marketing contract',
        met: ({ session }) =>
          (session.run.state.market?.contracts?.length ?? 0) > 0,
      },
      {
        id: 'offers-reviewed',
        description: 'Request market offers before signing',
        met: ({ calls }) =>
          calls.some((call) => call.name === 'get_market_offers'),
      },
    ],
  },
  {
    id: 'harvest-a-field',
    title: 'Run a harvest',
    instructions: [
      'Inspect crop maturity before harvesting.',
      'Create a harvest order only when a crop is ready.',
    ],
    exampleCalls: [
      { name: 'get_fields', args: {} },
      { name: 'harvest_field', args: { field_id: 'F-001' } },
    ],
    objectives: [
      {
        id: 'harvest-order',
        description: 'Create or complete a harvest work order',
        met: ({ session }) => hasHarvestWorkOrder(session.run.state),
      },
    ],
  },
];

/** Finds a curriculum scenario by id. */
export function findCurriculumScenario(
  scenarioId: string,
): CurriculumScenario | undefined {
  return CURRICULUM_SCENARIOS.find((scenario) => scenario.id === scenarioId);
}

/** Executes a human/scripted curriculum attempt and auto-grades its objectives. */
export async function runCurriculumAttempt(
  scenarioId: string,
  calls: readonly BatchCall[],
  options: { readonly seed?: string } = {},
): Promise<{ readonly grade: CurriculumGrade; readonly session: ToolSession }> {
  const scenario = findCurriculumScenario(scenarioId);
  if (scenario === undefined) {
    throw new RangeError(`unknown curriculum scenario: ${scenarioId}`);
  }
  const run = await createRun({
    seed: options.seed ?? `curriculum-${scenarioId}`,
  });
  const session = createSession(run);
  const results: ToolEnvelope[] = [];
  for (const call of calls) {
    const batch = await invokeBatch(session, [call]);
    results.push(...batch);
  }
  const objectives = scenario.objectives.map((objective) => ({
    id: objective.id,
    description: objective.description,
    met: objective.met({ session, calls, results }),
  }));
  const successfulCalls = results.filter((result) => result.ok).length;
  const failedCalls = results.length - successfulCalls;
  const metCount = objectives.filter((objective) => objective.met).length;
  const scorePct =
    objectives.length === 0
      ? 100
      : Math.round((metCount / objectives.length) * 100);
  return {
    session,
    grade: {
      scenarioId,
      passed: failedCalls === 0 && metCount === objectives.length,
      scorePct,
      objectives,
      successfulCalls,
      failedCalls,
      terminalNavCents: computeTerminalNav(session.run.state),
    },
  };
}

/** Compute terminal nav. */
function computeTerminalNav(state: FarmState): number {
  return withNpcCapacityAdjustmentForState(computeNav(state), state).total;
}

/** Structured human cohort summary exchanged between human baseline callers. */
export interface HumanCohortSummary {
  readonly participants: number;
  readonly attempts: number;
  readonly passed: number;
  readonly passRatePct: number;
  readonly medianScorePct: number;
}

/** Per-scenario cohort comparison view within a human baseline report. */
export interface HumanScenarioCohortComparison {
  readonly scenarioId: string;
  readonly cohorts: Readonly<Partial<Record<HumanCohort, HumanCohortSummary>>>;
}

/** Structured human baseline report exchanged between human baseline callers. */
export interface HumanBaselineReport {
  readonly schemaVersion: 1;
  readonly kind: 'human_baseline';
  readonly generatedAt: string;
  readonly generatedAtCallerSupplied: boolean;
  readonly modelRowsExcluded: boolean;
  readonly cohorts: Readonly<Record<HumanCohort, HumanCohortSummary>>;
  readonly scenarios: Readonly<Record<string, HumanCohortSummary>>;
  readonly cohortComparison: Readonly<
    Record<string, HumanScenarioCohortComparison>
  >;
  readonly entries: readonly HumanBaselineRecord[];
}

/** Creates a validated, separately-labelled human baseline record. */
export function createHumanBaselineRecord(input: {
  readonly participantId: string;
  readonly cohort: HumanCohort;
  readonly scenarioId: string;
  readonly grade: CurriculumGrade;
  readonly createdAt?: string;
}): HumanBaselineRecord {
  if (input.participantId.trim().length === 0) {
    throw new RangeError('participant ID must not be empty');
  }
  if (!HUMAN_COHORTS.includes(input.cohort)) {
    throw new RangeError(`unknown human cohort: ${input.cohort}`);
  }
  if (input.scenarioId.trim().length === 0) {
    throw new RangeError('scenario ID must not be empty');
  }
  if (
    !Number.isFinite(input.grade.scorePct) ||
    input.grade.scorePct < 0 ||
    input.grade.scorePct > 100
  ) {
    throw new RangeError('human baseline score must be within 0-100');
  }
  const createdAt = input.createdAt ?? new Date().toISOString();
  if (Number.isNaN(Date.parse(createdAt))) {
    throw new RangeError('human baseline createdAt must be a valid date');
  }
  return {
    schemaVersion: 1,
    kind: 'human_baseline',
    participantId: input.participantId,
    cohort: input.cohort,
    scenarioId: input.scenarioId,
    scorePct: input.grade.scorePct,
    passed: input.grade.passed,
    terminalNavCents: input.grade.terminalNavCents,
    createdAt,
  };
}

/** Pure kind classification over mixed rows; never publishes foreign rows. */
export interface HumanBaselineKindClassification {
  readonly humanRecords: readonly HumanBaselineRecord[];
  readonly foreignKinds: Readonly<Record<string, number>>;
  readonly modelRowsExcluded: boolean;
  readonly exclusionBasis: 'rejected-at-ingest' | 'derived-from-kind';
}

/**
 * Separates human-baseline rows from foreign kinds without publishing either.
 * The exclusion basis is observable here even though
 * `buildHumanBaselineReport` still rejects mixed input at ingest.
 */
export function classifyHumanBaselineRecords(
  records: readonly unknown[],
): HumanBaselineKindClassification {
  const humanRecords: HumanBaselineRecord[] = [];
  const foreignKinds: Record<string, number> = {};
  for (const entry of records) {
    const kind =
      entry !== null &&
      typeof entry === 'object' &&
      typeof (entry as { readonly kind?: unknown }).kind === 'string'
        ? (entry as { readonly kind: string }).kind
        : 'unknown';
    if (kind === 'human_baseline') {
      humanRecords.push(entry as HumanBaselineRecord);
    } else {
      foreignKinds[kind] = (foreignKinds[kind] ?? 0) + 1;
    }
  }
  const modelRowsExcluded = humanRecords.length === records.length;
  return {
    humanRecords,
    foreignKinds,
    modelRowsExcluded,
    exclusionBasis: modelRowsExcluded
      ? 'rejected-at-ingest'
      : 'derived-from-kind',
  };
}

/** Builds a human-only report; AI/model rows are never accepted into this board. */
export function buildHumanBaselineReport(
  records: readonly HumanBaselineRecord[],
  generatedAt?: string,
): HumanBaselineReport {
  const callerSupplied = generatedAt !== undefined;
  const resolvedAt = generatedAt ?? new Date().toISOString();
  if (Number.isNaN(Date.parse(resolvedAt))) {
    throw new RangeError('human baseline report date must be valid');
  }
  const classification = classifyHumanBaselineRecords(records);
  const invalid = records.find(
    (record) =>
      record.kind !== 'human_baseline' ||
      !HUMAN_COHORTS.includes(record.cohort),
  );
  if (invalid !== undefined) {
    throw new TypeError('human baseline report accepts only human records');
  }
  const modelRowsExcluded = classification.modelRowsExcluded;
  const byCohort: Record<HumanCohort, HumanBaselineRecord[]> = {
    novice: [],
    experienced: [],
    expert: [],
  };
  const byScenario = new Map<string, HumanBaselineRecord[]>();
  const byScenarioCohort = new Map<
    string,
    Map<HumanCohort, HumanBaselineRecord[]>
  >();
  for (const record of records) {
    byCohort[record.cohort].push(record);
    const group = byScenario.get(record.scenarioId) ?? [];
    group.push(record);
    byScenario.set(record.scenarioId, group);
    const cohortMap =
      byScenarioCohort.get(record.scenarioId) ??
      new Map<HumanCohort, HumanBaselineRecord[]>();
    const cohortGroup = cohortMap.get(record.cohort) ?? [];
    cohortGroup.push(record);
    cohortMap.set(record.cohort, cohortGroup);
    byScenarioCohort.set(record.scenarioId, cohortMap);
  }
  const compareById = (left: string, right: string) =>
    left < right ? -1 : left > right ? 1 : 0;
  return {
    schemaVersion: 1,
    kind: 'human_baseline',
    generatedAt: resolvedAt,
    generatedAtCallerSupplied: callerSupplied,
    modelRowsExcluded,
    cohorts: {
      novice: summarize(byCohort.novice),
      experienced: summarize(byCohort.experienced),
      expert: summarize(byCohort.expert),
    },
    scenarios: Object.fromEntries(
      [...byScenario.entries()]
        .sort(([left], [right]) => compareById(left, right))
        .map(([scenarioId, group]) => [scenarioId, summarize(group)]),
    ),
    cohortComparison: Object.fromEntries(
      [...byScenarioCohort.entries()]
        .sort(([left], [right]) => compareById(left, right))
        .map(([scenarioId, cohortMap]) => [
          scenarioId,
          {
            scenarioId,
            cohorts: Object.fromEntries(
              [...cohortMap.entries()]
                .sort(([left], [right]) => compareById(left, right))
                .map(([cohort, group]) => [cohort, summarize(group)]),
            ),
          },
        ]),
    ),
    entries: [...records].sort((left, right) =>
      left.createdAt < right.createdAt
        ? -1
        : left.createdAt > right.createdAt
          ? 1
          : left.participantId < right.participantId
            ? -1
            : left.participantId > right.participantId
              ? 1
              : 0,
    ),
  };
}

/** Summarize. */
function summarize(
  records: readonly HumanBaselineRecord[],
): HumanCohortSummary {
  const participants = new Set(records.map((record) => record.participantId));
  const passed = records.filter((record) => record.passed).length;
  const scores = records
    .map((record) => record.scorePct)
    .sort((left, right) => left - right);
  const middle = Math.floor(scores.length / 2);
  const medianScorePct =
    scores.length === 0
      ? 0
      : scores.length % 2 === 1
        ? (scores[middle] as number)
        : Math.round(
            ((scores[middle - 1] as number) + (scores[middle] as number)) / 2,
          );
  return {
    participants: participants.size,
    attempts: records.length,
    passed,
    passRatePct:
      records.length === 0 ? 0 : Math.round((passed / records.length) * 100),
    medianScorePct,
  };
}

/** Writes a human-only report for separate publication beside model leaderboards. */
export async function writeHumanBaselineReport(
  path: string,
  report: HumanBaselineReport,
): Promise<string> {
  await mkdir(dirname(resolve(path)), { recursive: true });
  await writeFile(path, JSON.stringify(report, null, 2), 'utf8');
  return path;
}

/** Returns the deterministic separate human-baseline report path. */
export function humanBaselineReportPath(dataDir: string): string {
  assertDataDir(dataDir);
  return resolve(dataDir, 'human-baselines', 'report.json');
}

/** Reads stored human-baseline records, returning an empty list when absent. */
export async function readHumanBaselineRecords(
  dataDir: string,
): Promise<readonly HumanBaselineRecord[]> {
  const path = humanBaselineRecordsPath(dataDir);
  let text: string;
  try {
    text = await readFile(path, 'utf8');
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      return [];
    }
    throw error;
  }
  const parsed = decodeJsonArtifact(text, `human baseline records ${path}`);
  if (!Array.isArray(parsed) || !parsed.every(isHumanBaselineRecord)) {
    throw new TypeError(`Invalid human baseline records: ${path}`);
  }
  return parsed;
}

/** Atomically writes a validated human-baseline record list. */
export async function writeHumanBaselineRecords(
  dataDir: string,
  records: readonly HumanBaselineRecord[],
): Promise<string> {
  if (!records.every(isHumanBaselineRecord)) {
    throw new TypeError('human baseline records failed validation');
  }
  const path = humanBaselineRecordsPath(dataDir);
  await mkdir(dirname(path), { recursive: true });
  const temporaryPath = join(dirname(path), `.records-${randomUUID()}.tmp`);
  try {
    await writeFile(temporaryPath, JSON.stringify(records, null, 2), {
      encoding: 'utf8',
      flag: 'wx',
    });
    await rename(temporaryPath, path);
  } catch (error) {
    try {
      await unlink(temporaryPath);
    } catch (cleanupError) {
      if (
        !(cleanupError instanceof Error) ||
        !('code' in cleanupError) ||
        cleanupError.code !== 'ENOENT'
      ) {
        throw new AggregateError(
          [error, cleanupError],
          `Could not write or clean up human baseline records: ${path}`,
        );
      }
    }
    throw error;
  }
  return path;
}

/** Appends one validated human-baseline record and returns the updated list. */
export async function appendHumanBaselineRecord(
  dataDir: string,
  record: HumanBaselineRecord,
): Promise<{
  readonly path: string;
  readonly records: readonly HumanBaselineRecord[];
}> {
  if (!isHumanBaselineRecord(record)) {
    throw new TypeError('human baseline record failed validation');
  }
  const records = [...(await readHumanBaselineRecords(dataDir)), record].sort(
    compareHumanBaselineRecords,
  );
  const path = await writeHumanBaselineRecords(dataDir, records);
  return { path, records };
}

/** Stable ordering shared by record persistence and reports. */
function compareHumanBaselineRecords(
  left: HumanBaselineRecord,
  right: HumanBaselineRecord,
): number {
  return left.createdAt < right.createdAt
    ? -1
    : left.createdAt > right.createdAt
      ? 1
      : left.participantId < right.participantId
        ? -1
        : left.participantId > right.participantId
          ? 1
          : left.scenarioId < right.scenarioId
            ? -1
            : left.scenarioId > right.scenarioId
              ? 1
              : 0;
}

/** Rejects relative data roots before composing deterministic artifact paths. */
function assertDataDir(dataDir: string): void {
  if (!isAbsolute(dataDir)) {
    throw new RangeError('run data directory must be an absolute path');
  }
}

export interface ModelScenarioComparisonRow {
  readonly scenarioId: string;
  readonly runId: string;
  readonly provider: string;
  readonly modelKey: string;
  readonly outcome: string;
  readonly terminalNavCents: number;
  readonly profitable: boolean;
}

export interface ModelCohortSummary {
  readonly attempts: number;
  readonly models: number;
  readonly profitableAttempts: number;
  readonly profitableRatePct: number;
  readonly medianTerminalNavCents: number;
}

export interface ScenarioHumanVsModelComparison {
  readonly scenarioId: string;
  readonly human: HumanCohortSummary;
  readonly model: ModelCohortSummary;
}

export interface HumanVsModelComparisonView {
  readonly schemaVersion: 1;
  readonly kind: 'human_vs_model_comparison';
  readonly generatedAt: string;
  readonly generatedAtCallerSupplied: boolean;
  readonly advisory: true;
  readonly ranked: false;
  readonly comparableDimensions: readonly ['labelled-only'];
  readonly modelRowsExclusionBasis: 'rejected-at-ingest' | 'derived-from-kind';
  readonly scenarios: Readonly<Record<string, ScenarioHumanVsModelComparison>>;
  readonly unmatchedScenarioIds: readonly string[];
}

export function modelScenarioRowFromResultRecord(
  record: RunResultRecord,
  scenarioId: string,
): ModelScenarioComparisonRow {
  if (scenarioId.trim().length === 0) {
    throw new RangeError('comparison scenario ID must not be empty');
  }
  if (!isRankable(record)) {
    throw new TypeError('model comparison rows must be rankable records');
  }
  return {
    scenarioId,
    runId: record.runId,
    provider: record.provider,
    modelKey: record.modelKey,
    outcome: record.score.outcome,
    terminalNavCents: record.score.terminal.total,
    profitable: record.score.profitable,
  };
}

export function modelRowsExclusionBasis(
  report: HumanBaselineReport,
): 'rejected-at-ingest' | 'derived-from-kind' {
  const allHuman = report.entries.every(
    (entry) => entry.kind === 'human_baseline',
  );
  return report.modelRowsExcluded && allHuman
    ? 'rejected-at-ingest'
    : 'derived-from-kind';
}

function summarizeModelRows(
  rows: readonly ModelScenarioComparisonRow[],
): ModelCohortSummary {
  const models = new Set(rows.map((row) => row.modelKey)).size;
  const profitableAttempts = rows.filter((row) => row.profitable).length;
  const navs = rows
    .map((row) => row.terminalNavCents)
    .sort((left, right) => left - right);
  const middle = Math.floor(navs.length / 2);
  const medianTerminalNavCents =
    navs.length === 0
      ? 0
      : navs.length % 2 === 1
        ? (navs[middle] as number)
        : Math.round(
            ((navs[middle - 1] as number) + (navs[middle] as number)) / 2,
          );
  return {
    attempts: rows.length,
    models,
    profitableAttempts,
    profitableRatePct:
      rows.length === 0
        ? 0
        : Math.round((profitableAttempts / rows.length) * 100),
    medianTerminalNavCents,
  };
}

function compareScenarioIds(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

export function buildHumanVsModelComparisonView(
  report: HumanBaselineReport,
  modelRows: readonly ModelScenarioComparisonRow[],
  generatedAt?: string,
): HumanVsModelComparisonView {
  const callerSupplied = generatedAt !== undefined;
  const resolvedAt = generatedAt ?? new Date().toISOString();
  if (Number.isNaN(Date.parse(resolvedAt))) {
    throw new RangeError('human-vs-model comparison date must be valid');
  }
  const byScenario = new Map<string, ModelScenarioComparisonRow[]>();
  for (const row of modelRows) {
    if (row.scenarioId.trim().length === 0) {
      throw new RangeError(
        'model comparison row scenario ID must not be empty',
      );
    }
    const group = byScenario.get(row.scenarioId) ?? [];
    group.push(row);
    byScenario.set(row.scenarioId, group);
  }
  const scenarios: Record<string, ScenarioHumanVsModelComparison> = {};
  for (const scenarioId of Object.keys(report.scenarios).sort(
    compareScenarioIds,
  )) {
    const human = report.scenarios[scenarioId];
    if (human === undefined) continue;
    scenarios[scenarioId] = {
      scenarioId,
      human,
      model: summarizeModelRows(byScenario.get(scenarioId) ?? []),
    };
  }
  const unmatchedScenarioIds = [...byScenario.keys()]
    .filter((scenarioId) => !Object.hasOwn(report.scenarios, scenarioId))
    .sort(compareScenarioIds);
  return {
    schemaVersion: 1,
    kind: 'human_vs_model_comparison',
    generatedAt: resolvedAt,
    generatedAtCallerSupplied: callerSupplied,
    advisory: true,
    ranked: false,
    comparableDimensions: ['labelled-only'],
    modelRowsExclusionBasis: modelRowsExclusionBasis(report),
    scenarios,
    unmatchedScenarioIds,
  };
}
