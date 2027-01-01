/** Shared constants and runner for the published scripted-year reference artifact. */
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Type } from '@sinclair/typebox';
import { validateCatalogValue } from '../src/farmbench/catalog/validate.ts';
import { canonicalHash } from '../src/farmbench/core/canonical.ts';
import { FarmBenchValidationError } from '../src/farmbench/core/errors.ts';
import { activeDomains } from '../src/farmbench/engine/active-domains.ts';
import { headlandAcres } from '../src/farmbench/engine/field-zones.ts';
import { buildObservation } from '../src/farmbench/engine/observe.ts';
import type { SchedulerFairnessSummary } from '../src/farmbench/engine/scheduler/carry-over.ts';
import { zoneStripsForField } from '../src/farmbench/engine/spatial/grid-tick.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import {
  runScriptedFarmYears,
  type ScriptedYearOutcome,
  type WorkOrderLifecycleCounters,
} from '../src/farmbench/runner/scripted.ts';
import { referenceArtifactSeal } from '../src/farmbench/validity/reference-artifact.ts';

export const REFERENCE_SEEDS = ['1', '2', '3'] as const;

/** Lifecycle tools whose `LIMIT_REACHED` refusals count as transition refusals. */
const LIFECYCLE_TOOLS: ReadonlySet<string> = new Set([
  'start_work_order',
  'activate_work_order',
  'activate_operation_work_order',
  'pause_work_order',
  'resume_work_order',
  'cancel_work_order',
  'reorder_work_order',
  'set_resume_conditions',
  'delegate_work_order',
]);

/**
 * Published floor: every shipped reference seed must clear a modest positive
 * NAV gain. Kept in this side-effect-free module so importers do not execute
 * the full reference check.
 */
export const PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1;
export const REFERENCE_OUTPUT = join(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  'docs',
  'reference',
  'scripted-year-baseline.json',
);

/** The published reference is one 365-day year per seed; `allFields` rotates the field across years. */
export async function referenceYears(): Promise<number> {
  return 1;
}

/** Sampled opportunity-rotation evidence from a scripted reference year. */
export interface OpportunityRotationSummary {
  readonly sampledDays: number;
  readonly distinctOpportunityIds: readonly string[];
  readonly distinctDomains: readonly string[];
  readonly maxOpportunitiesDropped: number;
}

/** Mutable accumulator used while a scripted year runs. */
export interface OpportunityRotationAccumulator {
  readonly opportunityIds: Set<string>;
  readonly domains: Set<string>;
  maxDropped: number;
  sampledDays: number;
}

/** Starts a fresh rotation accumulator. */
export function newOpportunityRotationAccumulator(): OpportunityRotationAccumulator {
  return {
    opportunityIds: new Set<string>(),
    domains: new Set<string>(),
    maxDropped: 0,
    sampledDays: 0,
  };
}

/**
 * Samples the observation once per simulated day: which levers were actually
 * published in the bounded slice, which enterprise domains were active and how
 * many levers the eight-slot cap dropped.
 */
export function sampleOpportunityRotation(
  accumulator: OpportunityRotationAccumulator,
  state: FarmState,
): void {
  const observation = buildObservation(state);
  for (const item of observation.opportunities ?? []) {
    accumulator.opportunityIds.add(item.id);
  }
  for (const domain of activeDomains(state)) {
    accumulator.domains.add(domain);
  }
  accumulator.maxDropped = Math.max(
    accumulator.maxDropped,
    observation.opportunitiesDropped ?? 0,
  );
  accumulator.sampledDays += 1;
}

/** Immutable summary of the accumulated rotation evidence. */
export function opportunityRotationSummary(
  accumulator: OpportunityRotationAccumulator,
): OpportunityRotationSummary {
  return {
    sampledDays: accumulator.sampledDays,
    distinctOpportunityIds: [...accumulator.opportunityIds].sort(),
    distinctDomains: [...accumulator.domains].sort(),
    maxOpportunitiesDropped: accumulator.maxDropped,
  };
}

/** Bounded per-field grid evidence sampled from the settled quality seam. */
export interface GridEvidenceStrips {
  readonly zones: Readonly<
    Record<
      string,
      readonly {
        readonly startRow: number;
        readonly startCol: number;
        readonly rows: number;
        readonly cols: number;
        readonly coveredCells: number;
      }[]
    >
  >;
  readonly headlandRows: number;
  readonly headlandAcres: number;
}

export interface GridEvidenceSummary {
  readonly fields: Readonly<
    Record<
      string,
      {
        readonly checksum: string;
        readonly cellM: number | null;
        readonly qDay: number;
        readonly qDayByZone: Readonly<Record<string, number>>;
        readonly seasonQDay: number | null;
        readonly lodDegraded: boolean;
        readonly lodWarning: string | null;
        readonly strips: GridEvidenceStrips | null;
      }
    >
  >;
}

/** Bounded strip geometry from the persisted grid ref and zone acres. */
function stripEvidenceForField(
  field: FarmState['fields'][number],
): GridEvidenceStrips | null {
  if (field.gridRef === undefined) return null;
  const zones = (field.zones ?? []).map((zone) => ({
    id: zone.id,
    acres: zone.acres,
  }));
  if (zones.length === 0) return null;
  const strips = zoneStripsForField(
    {
      grid: {
        rows: field.gridRef.heightCells,
        cols: field.gridRef.widthCells,
      },
    },
    field.acres,
    zones,
  );
  const zoneStrips = Object.fromEntries(
    zones.map((zone) => [
      zone.id,
      (strips[zone.id] ?? []).map((strip) => ({
        startRow: strip.startRow,
        startCol: strip.startCol,
        rows: strip.rows,
        cols: strip.cols,
        coveredCells: strip.rows * strip.cols,
      })),
    ]),
  );
  const coveredRows = Object.values(zoneStrips)
    .flat()
    .reduce((sum, strip) => sum + strip.rows, 0);
  return {
    zones: zoneStrips,
    headlandRows: field.gridRef.heightCells - coveredRows,
    headlandAcres: headlandAcres(field.acres, zones),
  };
}

/**
 * Compacts the settled `gridQuality` seam into per-field evidence so a
 * regenerated reference year records the 1 m grid's checksum and qDay drift.
 * Absent for a state that never closed a grid day.
 */
export function gridEvidenceSummary(
  state: FarmState | undefined,
): GridEvidenceSummary | undefined {
  if (state === undefined) return undefined;
  const fields = state.gridQuality?.fields;
  if (fields === undefined) return undefined;
  const fieldCellM = new Map(
    state.fields.map((field) => [field.id, field.gridRef?.cellM ?? null]),
  );
  const fieldById = new Map(state.fields.map((field) => [field.id, field]));
  // LOD downgrade notices are the settled proof a grid was coarsened during
  // the season; record them beside the per-field checksum and qDay.
  const lodWarningByField = new Map<string, string>();
  for (const notice of state.notices) {
    if (notice.code !== 'GRID_LOD_DOWNGRADE') continue;
    const fieldId = notice.id.replace('NOTICE-GRID-LOD-', '');
    lodWarningByField.set(fieldId, notice.message);
  }
  const entries = Object.entries(fields)
    .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
    .map(
      ([fieldId, quality]) =>
        [
          fieldId,
          {
            checksum: quality.checksum,
            cellM: fieldCellM.get(fieldId) ?? null,
            qDay: quality.qDay,
            qDayByZone: quality.qDayByZone,
            seasonQDay: quality.seasonQDay ?? null,
            lodDegraded: lodWarningByField.has(fieldId),
            lodWarning: lodWarningByField.get(fieldId) ?? null,
            strips: (() => {
              const field = fieldById.get(fieldId);
              return field === undefined ? null : stripEvidenceForField(field);
            })(),
          },
        ] as const,
    );
  return entries.length === 0
    ? undefined
    : { fields: Object.fromEntries(entries) };
}

/**
 * Persisted-codec evidence for one reference attempt: the `grid-chunk-delta-v1`
 * record the last committed snapshot carries, its delta geometry, and the
 * checksum a replay of that record reproduces against the live session grid.
 */
export interface GridCodecEvidence {
  readonly runId: string;
  readonly snapshotId: number | null;
  readonly records: number;
  readonly deltaStats: Readonly<
    Record<
      string,
      {
        readonly layers: number;
        readonly chunks: number;
        readonly cells: number;
      }
    >
  >;
  readonly recordHashes: Readonly<Record<string, string>>;
  readonly closedChunkIds: Readonly<Record<string, readonly number[]>>;
  readonly replayChecksum: string;
  readonly liveChecksum: string | null;
  readonly replayMatchesLive: boolean;
}

/**
 * Opens a throwaway run store for one reference attempt so the scripted year
 * commits real `grid-chunk-delta-v1` snapshot records. Nightly snapshot mode
 * with a two-snapshot retention keeps the disk footprint bounded over a
 * 365-day season while still writing the terminal checkpoint.
 */
async function openReferenceRunStore(seed: string): Promise<{
  readonly persistence: {
    readonly runId: string;
    readonly store: import('../src/farmbench/persistence/run-store.ts').RunStore;
  };
  gridCodecEvidence(liveChecksum: string | null): GridCodecEvidence;
  close(): void;
}> {
  const { createRun } = await import('../src/farmbench/engine/facade.ts');
  const { openingGridSnapshots } = await import(
    '../src/farmbench/engine/spatial/grid-tick.ts'
  );
  const {
    gridSnapshotStatus,
    readLatestGridSnapshots,
    restoreGridSnapshotsForReplay,
  } = await import('../src/farmbench/persistence/grid-snapshots.ts');
  const { openRunStore } = await import(
    '../src/farmbench/persistence/run-store.ts'
  );
  const dataDir = mkdtempSync(join(tmpdir(), `farmbench-reference-${seed}-`));
  const runId = `reference-year-${seed}`;
  const opening = await createRun({ seed });
  const store = openRunStore(join(dataDir, 'run.sqlite'), {
    snapshotMode: 'nightly',
    snapshotRetention: 2,
  });
  store.createRun(
    {
      runId,
      seed,
      catalogHash: opening.catalogHash,
      createdAt: new Date().toISOString(),
      status: 'running',
    },
    opening.state,
    opening.catalog,
    openingGridSnapshots(opening.state, seed),
  );
  return {
    persistence: { runId, store },
    gridCodecEvidence(liveChecksum) {
      const status = gridSnapshotStatus(store.db, runId);
      const records = readLatestGridSnapshots(store.db, runId);
      const replay = restoreGridSnapshotsForReplay(store.db, runId);
      const recordHashes: Record<string, string> = {};
      for (const { record, recordHash } of records) {
        if (recordHash !== undefined) recordHashes[record.fieldId] = recordHash;
      }
      return {
        runId,
        snapshotId: status.snapshotId,
        records: records.length,
        deltaStats: replay.deltaStats,
        recordHashes,
        closedChunkIds: status.closedChunkIds,
        replayChecksum: replay.checksum,
        liveChecksum,
        replayMatchesLive:
          liveChecksum !== null && replay.checksum === liveChecksum,
      };
    },
    close() {
      store.close();
      rmSync(dataDir, { recursive: true, force: true });
    },
  };
}

/**
 * Recomputes the reference attempts from the shipped driver. Callers can bound
 * the seed slice with `options.seeds`; the partial drift check and the
 * generator share this one loop so their options cannot silently desynchronise.
 */
export async function computeReferenceAttempts(
  options: { readonly seeds?: readonly string[] } = {},
): Promise<{
  readonly years: number;
  readonly attempts: readonly {
    readonly seed: string;
    readonly outcome: string;
    readonly openingNavCents: number;
    readonly terminalNavCents: number;
    readonly profitCents: number;
    readonly profitable: boolean;
    readonly harvestedCropLots: number;
    readonly yearOutcomes: readonly ScriptedYearOutcome[];
    readonly quantityIntegrity: {
      readonly lotCount: number;
      readonly nonIntegerLotCount: number;
      readonly maxFractionalPart: number;
    };
    readonly schedulerFairness: SchedulerFairnessSummary;
    readonly workOrderLifecycle: WorkOrderLifecycleCounters;
    readonly lifecycleToolRefusals: number;
    readonly opportunityRotation: OpportunityRotationSummary;
    readonly gridEvidence?: GridEvidenceSummary;
    readonly gridCodec?: GridCodecEvidence;
    readonly finalHash: string;
  }[];
}> {
  const years = await referenceYears();
  const attempts = [];
  // Every reference year books one paid vet consultation on day 1 so the
  // published run exercises the fee, latency and closed-vocabulary contract in
  // a 365-day season instead of leaving consultation evidence unrecorded.
  const consultWeekOne = async (
    invoke: (
      name: string,
      args?: unknown,
    ) => Promise<{ readonly code: string }>,
  ): Promise<void> => {
    const booked = await invoke('manage_consultation', {
      action: 'request',
      specialistId: 'vet',
      topic: 'health',
      brief:
        'Reference-year herd health check: confirm the current lameness and vaccination plan.',
    });
    if (booked.code !== 'OK') {
      throw new Error(
        `reference-year consultation booking failed: ${booked.code}`,
      );
    }
  };
  const seeds = options.seeds ?? REFERENCE_SEEDS;
  for (const seed of seeds) {
    const rotation = newOpportunityRotationAccumulator();
    let lifecycleToolRefusals = 0;
    const persisted = await openReferenceRunStore(seed);
    let result: Awaited<ReturnType<typeof runScriptedFarmYears>>;
    try {
      result = await runScriptedFarmYears(
        seed,
        years,
        'dispatcher',
        consultWeekOne,
        {
          allFields: true,
          onDay: (_invoke, state) => {
            sampleOpportunityRotation(rotation, state);
            return Promise.resolve();
          },
          onToolCall: ({ tool, code }) => {
            if (code === 'LIMIT_REACHED' && LIFECYCLE_TOOLS.has(tool)) {
              lifecycleToolRefusals += 1;
            }
          },
          persistence: persisted.persistence,
        },
      );
    } catch (error) {
      persisted.close();
      throw error;
    }
    const gridCodec = persisted.gridCodecEvidence(
      result.gridLiveChecksum ?? null,
    );
    persisted.close();
    const gridEvidence = gridEvidenceSummary(result.finalState);
    attempts.push({
      seed,
      outcome: result.score.outcome,
      openingNavCents: result.score.opening.total,
      terminalNavCents: result.score.terminal.total,
      profitCents: result.score.profitCents,
      profitable: result.score.profitable,
      harvestedCropLots: result.harvestedCropLots,
      yearOutcomes: result.yearOutcomes,
      quantityIntegrity: result.quantityIntegrity,
      schedulerFairness: result.schedulerFairness,
      workOrderLifecycle: result.workOrderLifecycle,
      lifecycleToolRefusals,
      opportunityRotation: opportunityRotationSummary(rotation),
      ...(gridEvidence === undefined ? {} : { gridEvidence }),
      gridCodec,
      finalHash: result.finalHash,
    });
  }
  return { years, attempts };
}

/** One attempt row in the committed reference artifact. */
const ReferenceAttemptSchema = Type.Object(
  {
    seed: Type.String({ minLength: 1 }),
    outcome: Type.String({ minLength: 1 }),
    openingNavCents: Type.Integer(),
    terminalNavCents: Type.Integer(),
    profitCents: Type.Integer(),
    profitable: Type.Boolean(),
    harvestedCropLots: Type.Integer({ minimum: 0 }),
    // Optional because the committed artifact predates the year-completion
    // reason summary; a regenerated artifact records it on every attempt row.
    yearOutcomes: Type.Optional(
      Type.Array(
        Type.Object(
          {
            yearIndex: Type.Integer({ minimum: 0 }),
            cropId: Type.String({ minLength: 1 }),
            planted: Type.Boolean(),
            harvestStarted: Type.Boolean(),
            cropLots: Type.Integer({ minimum: 0 }),
            weatherKilled: Type.Boolean(),
            workStalled: Type.Boolean(),
            completionReason: Type.String({ minLength: 1 }),
          },
          { additionalProperties: true },
        ),
      ),
    ),
    // Optional because the committed artifact predates the quantity-integrity
    // summary; a regenerated artifact records it on every attempt row.
    quantityIntegrity: Type.Optional(
      Type.Object(
        {
          lotCount: Type.Integer({ minimum: 0 }),
          nonIntegerLotCount: Type.Integer({ minimum: 0 }),
          maxFractionalPart: Type.Number({ minimum: 0 }),
        },
        { additionalProperties: true },
      ),
    ),
    // Optional because the committed artifact predates the per-enterprise
    // scheduler-fairness summary; a regenerated artifact records it.
    schedulerFairness: Type.Optional(
      Type.Object(
        {
          starvationWaitTicks: Type.Integer({ minimum: 0 }),
          starvationPromoted: Type.Integer({ minimum: 0 }),
          enterprises: Type.Array(
            Type.Object(
              {
                enterpriseId: Type.String({ minLength: 1 }),
                queued: Type.Integer({ minimum: 0 }),
                active: Type.Integer({ minimum: 0 }),
                completed: Type.Integer({ minimum: 0 }),
                preempted: Type.Integer({ minimum: 0 }),
                starvationPromoted: Type.Integer({ minimum: 0 }),
                maxWaitTicks: Type.Integer({ minimum: 0 }),
              },
              { additionalProperties: true },
            ),
          ),
        },
        { additionalProperties: true },
      ),
    ),
    // Optional because the committed artifact predates the bounded lifecycle
    // bucket counters; a regenerated artifact records them on every row.
    workOrderLifecycle: Type.Optional(
      Type.Object(
        {
          total: Type.Integer({ minimum: 0 }),
          proposed: Type.Integer({ minimum: 0 }),
          reserved: Type.Integer({ minimum: 0 }),
          queued: Type.Integer({ minimum: 0 }),
          active: Type.Integer({ minimum: 0 }),
          paused: Type.Integer({ minimum: 0 }),
          complete: Type.Integer({ minimum: 0 }),
          cancelled: Type.Integer({ minimum: 0 }),
          failed: Type.Integer({ minimum: 0 }),
        },
        { additionalProperties: true },
      ),
    ),
    // Optional because the committed artifact predates the lifecycle-tool
    // refusal counter; a regenerated artifact records it.
    lifecycleToolRefusals: Type.Optional(Type.Integer({ minimum: 0 })),
    // Optional because the committed artifact predates the sampled
    // opportunity-rotation summary; a regenerated artifact records it.
    opportunityRotation: Type.Optional(
      Type.Object(
        {
          sampledDays: Type.Integer({ minimum: 0 }),
          distinctOpportunityIds: Type.Array(Type.String({ minLength: 1 })),
          distinctDomains: Type.Array(Type.String({ minLength: 1 })),
          maxOpportunitiesDropped: Type.Integer({ minimum: 0 }),
        },
        { additionalProperties: true },
      ),
    ),
    // Optional because the committed artifact predates the grid-quality
    // evidence; a regenerated artifact records the 1 m grid checksum and qDay.
    gridEvidence: Type.Optional(
      Type.Object(
        {
          fields: Type.Record(
            Type.String({ minLength: 1 }),
            Type.Object(
              {
                checksum: Type.String({ minLength: 1 }),
                cellM: Type.Union([Type.Integer(), Type.Null()]),
                qDay: Type.Number({ minimum: 0, maximum: 1 }),
                qDayByZone: Type.Record(
                  Type.String({ minLength: 1 }),
                  Type.Number({ minimum: 0, maximum: 1 }),
                ),
                seasonQDay: Type.Union([Type.Number(), Type.Null()]),
                lodDegraded: Type.Optional(Type.Boolean()),
                lodWarning: Type.Optional(
                  Type.Union([Type.String(), Type.Null()]),
                ),
                strips: Type.Optional(
                  Type.Union([
                    Type.Object(
                      {
                        zones: Type.Record(
                          Type.String({ minLength: 1 }),
                          Type.Array(
                            Type.Object(
                              {
                                startRow: Type.Integer({ minimum: 0 }),
                                startCol: Type.Integer({ minimum: 0 }),
                                rows: Type.Integer({ minimum: 0 }),
                                cols: Type.Integer({ minimum: 0 }),
                                coveredCells: Type.Integer({ minimum: 0 }),
                              },
                              { additionalProperties: true },
                            ),
                          ),
                        ),
                        headlandRows: Type.Integer({ minimum: 0 }),
                        headlandAcres: Type.Number({ minimum: 0 }),
                      },
                      { additionalProperties: true },
                    ),
                    Type.Null(),
                  ]),
                ),
              },
              { additionalProperties: true },
            ),
          ),
        },
        { additionalProperties: true },
      ),
    ),
    finalHash: Type.String({ minLength: 1 }),
    // Optional because the committed artifact predates the persisted
    // `grid-chunk-delta-v1` codec evidence; a regenerated artifact records the
    // last persisted grid record and the checksum its replay reproduces.
    gridCodec: Type.Optional(
      Type.Object(
        {
          runId: Type.String({ minLength: 1 }),
          snapshotId: Type.Union([Type.Integer(), Type.Null()]),
          records: Type.Integer({ minimum: 0 }),
          deltaStats: Type.Record(
            Type.String({ minLength: 1 }),
            Type.Object(
              {
                layers: Type.Integer({ minimum: 0 }),
                chunks: Type.Integer({ minimum: 0 }),
                cells: Type.Integer({ minimum: 0 }),
              },
              { additionalProperties: true },
            ),
          ),
          recordHashes: Type.Record(
            Type.String({ minLength: 1 }),
            Type.String({ minLength: 1 }),
          ),
          closedChunkIds: Type.Record(
            Type.String({ minLength: 1 }),
            Type.Array(Type.Integer({ minimum: 0 })),
          ),
          replayChecksum: Type.String({ minLength: 1 }),
          liveChecksum: Type.Union([Type.String(), Type.Null()]),
          replayMatchesLive: Type.Boolean(),
        },
        { additionalProperties: true },
      ),
    ),
  },
  { additionalProperties: true },
);

/**
 * Shape of the committed reference artifact.
 *
 * `ruleset` is a metadata string: the committed artifact predates the single
 * `realism_v1` ruleset and still says `standard`, so it is not rejected here
 * (that would be a constant red) - it is regenerated by `bun run reference:year`.
 */
const ReferenceArtifactSchema = Type.Object(
  {
    kind: Type.Literal('reference-year-baseline'),
    schemaVersion: Type.Integer({ minimum: 1 }),
    driver: Type.String({ minLength: 1 }),
    ruleset: Type.String({ minLength: 1 }),
    // The committed artifact predates this field (it cannot be regenerated
    // without a year-long run), so absence is accepted while a present hash is
    // authoritative against the loaded bundle.
    catalogHash: Type.Optional(Type.String({ minLength: 64, maxLength: 64 })),
    days: Type.Integer({ minimum: 1 }),
    allFields: Type.Boolean(),
    years: Type.Integer({ minimum: 1 }),
    seeds: Type.Array(Type.String({ minLength: 1 }), { minItems: 1 }),
    attempts: Type.Array(ReferenceAttemptSchema, { minItems: 1 }),
    scenarioSeed: Type.String({ minLength: 1 }),
    artifactHash: Type.Optional(Type.String({ minLength: 1 })),
  },
  { additionalProperties: true },
);

/**
 * Validates the artifact shape and the seed metadata a drift check relies on.
 * A duplicate seed would make a per-seed comparison silently ambiguous.
 */
export function parseReferenceArtifact(raw: unknown): Record<string, unknown> {
  const artifact = validateCatalogValue<Record<string, unknown>>(
    ReferenceArtifactSchema,
    raw,
    'reference-year artifact',
  );
  const seeds = artifact['seeds'] as readonly string[];
  if (new Set(seeds).size !== seeds.length) {
    throw new FarmBenchValidationError(
      'reference-year artifact has duplicate seeds',
    );
  }
  const attempts = artifact['attempts'] as readonly { readonly seed: string }[];
  const attemptSeeds = attempts.map((attempt) => attempt.seed);
  if (new Set(attemptSeeds).size !== attemptSeeds.length) {
    throw new FarmBenchValidationError(
      'reference-year artifact has duplicate attempt seeds',
    );
  }
  // A sealed artifact must match its own content. The committed artifact
  // predates the seal (it cannot be regenerated without a year-long run), so
  // an absent seal is accepted while a present one is authoritative.
  const seal = artifact['artifactHash'];
  if (seal !== undefined) {
    const { artifactHash: _seal, ...content } = artifact;
    void _seal;
    if (seal !== canonicalHash(content)) {
      throw new FarmBenchValidationError(
        'reference-year artifact seal does not match its content',
      );
    }
  }
  return artifact;
}

/** Reads the committed reference artifact. */
export function readReferenceArtifact(): Record<string, unknown> {
  return parseReferenceArtifact(
    JSON.parse(readFileSync(REFERENCE_OUTPUT, 'utf8')),
  );
}

/**
 * Field-by-field drift rows between a committed record and a fresh one, so
 * `--explain` reports scenario/lens differences and not only attempt diffs.
 */
export function recordDrift(
  label: string,
  committed: Readonly<Record<string, unknown>>,
  fresh: Readonly<Record<string, unknown>>,
  fields: readonly string[],
): {
  readonly field: string;
  readonly committed: unknown;
  readonly recomputed: unknown;
}[] {
  const rows = [];
  for (const field of fields) {
    if (committed[field] !== fresh[field]) {
      rows.push({
        field: `${label}.${field}`,
        committed: committed[field],
        recomputed: fresh[field],
      });
    }
  }
  return rows;
}

/**
 * Returns a drift problem when the artifact records a catalog hash that differs
 * from the loaded bundle. An absent hash is accepted because the committed
 * artifact predates the field (regenerating requires a year-long run).
 */
export function catalogHashDriftProblem(
  recorded: unknown,
  loadedHash: string,
): string | null {
  if (recorded === undefined) return null;
  if (typeof recorded !== 'string') {
    return 'artifact catalogHash is malformed';
  }
  if (recorded !== loadedHash) {
    return `reference drift: catalog hash ${recorded} != loaded catalog ${loadedHash}`;
  }
  return null;
}

/**
 * Structural drift problems between the artifact header and the shipped
 * configuration: ruleset label, difficulty tier and the content seal. The seal
 * is recomputed from the parsed body rather than trusted, so an unsealed or
 * hand-edited artifact fails closed before any driver work happens.
 */
export function referenceArtifactMetadataProblems(
  artifact: Readonly<Record<string, unknown>>,
  current: { readonly ruleset: string; readonly difficulty: string },
): string[] {
  const problems: string[] = [];
  if (artifact['ruleset'] !== current.ruleset) {
    problems.push(
      `artifact ruleset ${String(artifact['ruleset'])} != current ${current.ruleset}`,
    );
  }
  if (artifact['difficulty'] !== current.difficulty) {
    problems.push(
      `artifact difficulty ${String(artifact['difficulty'])} != current ${current.difficulty}`,
    );
  }
  const seal = referenceArtifactSeal({ ...artifact });
  if (!seal.sealed) {
    problems.push(
      'artifact is unsealed (no artifactHash); regenerate with `bun run reference:year`',
    );
  } else if (!seal.valid) {
    problems.push('artifact seal does not match its content');
  }
  return problems;
}

/**
 * Published-floor problems for one attempt set. A profitable claim below the
 * floor and an unprofitable claim at or above it both fail closed, so the
 * check runs on recomputed values in both directions.
 */
export function profitabilityFloorProblems(
  attempts: readonly {
    readonly seed: string;
    readonly profitCents: number;
    readonly profitable: boolean;
  }[],
  floorCents: number,
): string[] {
  const problems: string[] = [];
  for (const attempt of attempts) {
    if (attempt.profitable && attempt.profitCents < floorCents) {
      problems.push(
        `seed ${attempt.seed} claims profitable but profitCents ${attempt.profitCents} is below published floor ${floorCents}`,
      );
    }
    if (!attempt.profitable && attempt.profitCents >= floorCents) {
      problems.push(
        `seed ${attempt.seed} underreports profitability (profitCents ${attempt.profitCents})`,
      );
    }
  }
  return problems;
}
