import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Elysia } from 'elysia';
import { pipe, sort, sortBy, take, unique } from 'remeda';
import type { UnknownRecord } from 'type-fest';
import {
  stateInvariantVerdicts,
  stateProbeAudit,
  stateUniquenessChecks,
} from '../../../../farmbench/engine/state/invariants.ts';
import { secretExposureScan } from '../../../../farmbench/validity/capabilities.ts';
import { PERFORMANCE_BUDGETS } from '../../../../farmbench/validity/performance.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
  assertStateInvariants,
  buildObservation,
  CHART_OF_ACCOUNTS,
  canonicalHash,
  catalogProvenanceRegister,
  type FarmState,
  inspectRun,
  isRankable,
  loadRunResultRecords,
  measureLiveToolBoundary,
  type RunResultRecord,
  terminalNavCents,
  verifyRunArchiveManifest,
  verifyRunManifest,
} from '../benchmark.ts';
import type { ServerContext } from '../context.ts';
import { badRequest, isMissingFile, notFound, ok } from '../errors.ts';
import type { RequestContext, RouteContext } from '../http.ts';
import { routeParam } from '../http.ts';
import {
  assertRealPathContained,
  decodeRunRef,
  encodeRunRef,
  listRunIdentities,
  pathExists,
  readJsonFile,
  repositoryRoot,
  resolveRunDirectory,
} from '../paths.ts';
import { promptBudgetView } from '../prompt-budget.ts';
import {
  CompareQuerySchema,
  type CompareRunHeader,
  type CompareSeriesPoint,
  type CompareView,
  type FrameDiffSection,
  type FrameDiffView,
  type ReplayFrameView,
  type ReplayPage,
  ReplayQuerySchema,
  ReplayStateQuerySchema,
  type ReplayStateView,
  type RunCommitRowView,
  type RunDetail,
  type RunIntegrityView,
  type RunLedgerView,
  type RunListItem,
  RunRefParamsSchema,
  type RunReportView,
  RunsQuerySchema,
  type TimelineEntryView,
  type TimelineView,
  type TranscriptEntryView,
  type TranscriptView,
  type ValidityReleaseView,
  type ValiditySummaryView,
} from '../protocol.ts';
import {
  manifestView,
  provenanceView,
  runListItem,
  scoreView,
} from '../redact.ts';
import { queryInt, queryString } from '../request.ts';
import {
  buildValidityRelease,
  buildValiditySummary,
  type ValidityReleaseInput,
} from '../validity-summary.ts';

// @lat: [[operator-dashboard#Operator dashboard#Read-only evidence routes#Run, season and lens routes]]
const MAX_RUNS_PAGE = 200;
const MAX_REPLAY_PAGE = 500;
const MAX_TRANSCRIPT_PAGE = 200;
const MAX_EVIDENCE_ROWS = 200;
const MAX_COMMIT_ROWS = 50;

async function resultRecords(
  dataDir: string,
): Promise<Map<string, RunResultRecord>> {
  try {
    const records = await loadRunResultRecords(dataDir);
    return new Map(records.map((record) => [record.runId, record]));
  } catch (error) {
    if (isMissingFile(error) || error instanceof AggregateError) {
      return new Map();
    }
    throw error;
  }
}

async function readManifest(directory: string) {
  const raw = await readJsonFile(join(directory, 'manifest.json'));
  if (typeof raw !== 'object' || raw === null) return undefined;
  const record = raw as UnknownRecord;
  if (
    typeof record['runId'] !== 'string' ||
    typeof record['stateHash'] !== 'string' ||
    typeof record['catalogHash'] !== 'string' ||
    typeof record['createdAt'] !== 'string'
  ) {
    return undefined;
  }
  return manifestView({
    runId: record['runId'],
    stateHash: record['stateHash'],
    catalogHash: record['catalogHash'],
    createdAt: record['createdAt'],
    ...(typeof record['rulesetId'] === 'string'
      ? { rulesetId: record['rulesetId'] }
      : {}),
    ...(typeof record['difficulty'] === 'string'
      ? { difficulty: record['difficulty'] }
      : {}),
    ...(typeof record['observabilityLevel'] === 'string'
      ? { observabilityLevel: record['observabilityLevel'] }
      : {}),
    ...(typeof record['perturbationProfile'] === 'string'
      ? { perturbationProfile: record['perturbationProfile'] }
      : {}),
  });
}

async function openRun(context: ServerContext, runRef: string) {
  const identity = decodeRunRef(runRef);
  const directory = resolveRunDirectory(context.dataDir, identity);
  if (!(await pathExists(directory))) throw notFound('Run not found');
  await assertRealPathContained(context.dataDir, directory);
  const inspected = inspectRun({ dataDir: context.dataDir }, identity);
  return { identity, directory, store: inspected.store };
}

/**
 * The release report the validity CLI stores after a release workflow. The
 * file is repository-level, so the route reads it from the repository root
 * and never invents gate verdicts when it is absent or malformed.
 */
const RELEASE_ARTIFACT_PATH = join(repositoryRoot, 'dist', 'release.json');

async function readReleaseArtifact(): Promise<unknown> {
  try {
    return await readJsonFile(RELEASE_ARTIFACT_PATH);
  } catch {
    return undefined;
  }
}

/** Structurally validates the stored report before any gate reads it. */
function releaseInputFrom(raw: unknown): ValidityReleaseInput | undefined {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw))
    return undefined;
  const validity = (raw as UnknownRecord)['validity'];
  if (
    typeof validity !== 'object' ||
    validity === null ||
    Array.isArray(validity)
  )
    return undefined;
  const report = (validity as UnknownRecord)['report'];
  if (typeof report !== 'object' || report === null || Array.isArray(report))
    return undefined;
  const record = report as UnknownRecord;
  const publishable = record['publishable'];
  const results = record['results'];
  if (typeof publishable !== 'boolean' || !Array.isArray(results))
    return undefined;
  const rows: {
    id: string;
    name: string;
    pass: boolean;
    evidence: string;
  }[] = [];
  for (const entry of results) {
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry))
      continue;
    const row = entry as UnknownRecord;
    const id = row['id'];
    const pass = row['pass'];
    if (typeof id !== 'string' || typeof pass !== 'boolean') continue;
    rows.push({
      id,
      name: typeof row['name'] === 'string' ? row['name'] : '',
      pass,
      evidence: typeof row['evidence'] === 'string' ? row['evidence'] : '',
    });
  }
  return { publishable, results: rows };
}

/**
 * Run-artifact validity rows shared by the report and release routes. Only
 * what the saved run record proves is reported; the V-gate evidence stays with
 * the release tooling.
 */
async function validitySummaryFor(
  context: ServerContext,
  runId: string,
  directory: string,
  store: Awaited<ReturnType<typeof openRun>>['store'],
  manifest: Awaited<ReturnType<typeof readManifest>>,
  record: RunResultRecord | undefined,
  release: ValidityReleaseInput | undefined,
): Promise<ValiditySummaryView> {
  const storedScore = store.readRunScore(runId);
  const archivePresent = await pathExists(join(directory, 'archive.json'));
  const latest = store.readLatestSnapshot(runId);
  const manifestVerified =
    manifest === undefined
      ? undefined
      : latest === null
        ? false
        : await verifyRunManifest(
            directory,
            runId,
            latest,
            context.catalog.hash,
          );
  const archiveVerified = archivePresent
    ? await verifyRunArchiveManifest(directory, runId)
    : undefined;
  // The V9 secret scan is the engine's own capability scan over the public
  // payloads this route can serve, against the configured provider keys.
  // Matches are counted by position and digest; the credential is never
  // echoed. A configured key that never appears yields a clean scan, and an
  // unconfigured key set cannot match anything.
  const secretHits = secretExposureScan(
    [release, record],
    context.providerKeys.secrets(),
  );
  const v9 = release?.results.find((result) => result.id === 'V9');
  return buildValiditySummary({
    manifestPresent: manifest !== undefined,
    ...(manifestVerified === undefined ? {} : { manifestVerified }),
    archivePresent,
    ...(archiveVerified === undefined ? {} : { archiveVerified }),
    ...(record === undefined
      ? {}
      : {
          ranked: isRankable(record),
          ...(record.excludedFromRanking === undefined
            ? {}
            : { excludedFromRanking: record.excludedFromRanking }),
          ...(record.failureClass === undefined
            ? {}
            : { failureClass: record.failureClass }),
          ...(record.provenanceFingerprint === undefined
            ? {}
            : { provenanceFingerprint: record.provenanceFingerprint }),
        }),
    scorePresent: storedScore !== null || record !== undefined,
    security: {
      boundary: measureLiveToolBoundary(),
      commitmentRecorded: record?.provenance?.seasonCommitment !== undefined,
      secretScan: {
        state: secretHits.length > 0 ? 'hit' : 'clean',
        hitCount: secretHits.length,
      },
      recordSource: release === undefined ? 'mixed' : 'measured',
      gateState: v9 === undefined ? 'not-evaluated' : v9.pass ? 'pass' : 'fail',
      gateDetail:
        v9?.evidence ??
        'The release report that evaluates V9 is not stored with this run, so no gate verdict exists here.',
    },
    ...(release === undefined ? {} : { release }),
  });
}

function ledgerEvidence(store: unknown, runId: string): readonly unknown[] {
  const reader = store as {
    readLedgerEvidence?: (runId: string) => readonly unknown[];
  };
  return reader.readLedgerEvidence?.(runId) ?? [];
}

function atOrBeforeTick(rows: readonly unknown[], tick: number): unknown[] {
  return rows
    .filter((row) => {
      if (typeof row !== 'object' || row === null) return false;
      const rowTick = (row as UnknownRecord)['tick'];
      return typeof rowTick !== 'number' || rowTick <= tick;
    })
    .slice(-MAX_EVIDENCE_ROWS);
}

function summarizePayload(payload: string): string {
  try {
    const parsed: unknown = JSON.parse(payload);
    if (typeof parsed !== 'object' || parsed === null)
      return payload.slice(0, 200);
    const record = parsed as UnknownRecord;
    for (const key of ['kind', 'summary', 'message', 'phase']) {
      const value = record[key];
      if (typeof value === 'string') return value.slice(0, 200);
    }
    return JSON.stringify(record).slice(0, 200);
  } catch {
    return payload.slice(0, 200);
  }
}

function diffStates(from: FarmState, to: FarmState): FrameDiffSection[] {
  const sections: {
    readonly section: string;
    readonly select: (state: FarmState) => unknown;
    readonly summary: (
      before: unknown,
      after: unknown,
      from: FarmState,
      to: FarmState,
    ) => string;
  }[] = [
    {
      section: 'clock',
      select: (state) => state.clock,
      summary: () => 'changed',
    },
    {
      section: 'finance',
      select: (state) => state.finance,
      summary: (_before, _after, left, right) =>
        `cash ${left.finance.cashCents} -> ${right.finance.cashCents}; debt ${left.finance.debtCents} -> ${right.finance.debtCents}`,
    },
    {
      section: 'fields',
      select: (state) => state.fields,
      summary: arraySummary,
    },
    {
      section: 'livestock',
      select: (state) => state.livestock,
      summary: arraySummary,
    },
    {
      section: 'inventory',
      select: (state) => state.inventory,
      summary: arraySummary,
    },
    {
      section: 'workOrders',
      select: (state) => state.workOrders,
      summary: arraySummary,
    },
    {
      section: 'obligations',
      select: (state) => state.obligations,
      summary: arraySummary,
    },
    {
      section: 'events',
      select: (state) => state.events,
      summary: arraySummary,
    },
  ];
  return sections.map(({ section, select, summary }) => {
    const before = select(from);
    const after = select(to);
    const changed = JSON.stringify(before) !== JSON.stringify(after);
    return {
      section,
      changed,
      summary: changed ? summary(before, after, from, to) : 'unchanged',
    };
  });
}

function arraySummary(before: unknown, after: unknown): string {
  if (Array.isArray(before) && Array.isArray(after)) {
    return `${before.length} -> ${after.length}`;
  }
  return 'changed';
}

const MAX_COMPARE_FRAMES = 500;

interface ComparePoint {
  readonly day: number;
  readonly navCents: number;
  readonly cashCents: number;
}

async function loadCompareSide(
  context: ServerContext,
  runRef: string,
): Promise<{
  header: CompareRunHeader;
  byDay: Map<number, ComparePoint>;
  seed?: string;
}> {
  const { identity, store } = await openRun(context, runRef);
  try {
    const snapshots = store.listSnapshots(identity.runId);
    const limit = Math.min(snapshots.length, MAX_COMPARE_FRAMES);
    const byDay = new Map<number, ComparePoint>();
    let rulesetId: string | undefined;
    for (let offset = 0; offset < limit; offset += 100) {
      const frames = store.readSnapshotStates(identity.runId, {
        offset,
        limit: Math.min(100, limit - offset),
      });
      for (const frame of frames) {
        rulesetId = frame.state.runConfig?.rulesetId ?? rulesetId;
        byDay.set(frame.clock.day, {
          day: frame.clock.day,
          navCents: terminalNavCents(frame.state, 'completed'),
          cashCents: frame.state.finance.cashCents,
        });
      }
    }
    const run = store.readRun(identity.runId);
    return {
      header: {
        runRef: encodeRunRef(identity),
        runId: identity.runId,
        provider: identity.provider,
        modelKey: identity.modelKey,
        autonomy: identity.provider === 'human' ? 'human' : 'ai',
        truncated: snapshots.length > limit,
        ...(rulesetId === undefined ? {} : { rulesetId }),
        ...(run === null
          ? {}
          : {
              catalogHash: run.meta.catalogHash,
            }),
        days: byDay.size,
      },
      byDay,
      ...(run === null ? {} : { seed: run.meta.seed }),
    };
  } finally {
    store.close();
  }
}

// @lat: [[operator-dashboard#Operator dashboard#Read-only evidence routes]]
export function createRunRoutes(context: ServerContext) {
  return new Elysia({ name: 'run-routes' })
    .get(
      '/api/runs',
      async ({ request }: RequestContext) => {
        const url = new URL(request.url);
        const limit = queryInt(url, 'limit', {
          min: 1,
          max: MAX_RUNS_PAGE,
          fallback: 50,
        });
        const offset = queryInt(url, 'offset', {
          min: 0,
          max: Number.MAX_SAFE_INTEGER,
          fallback: 0,
        });
        const outcome = queryString(url, 'outcome', { maxLength: 64 });
        const provider = queryString(url, 'provider', { maxLength: 128 });
        const seasonId = queryString(url, 'seasonId', { maxLength: 256 });
        const records = await resultRecords(context.dataDir);
        const items: { item: RunListItem; createdAt: string }[] = [];
        for (const { identity, directory } of await listRunIdentities(
          context.dataDir,
        )) {
          if (provider !== undefined && identity.provider !== provider)
            continue;
          const record = records.get(identity.runId);
          if (outcome !== undefined && record?.score.outcome !== outcome)
            continue;
          if (seasonId !== undefined && record?.seasonId !== seasonId) continue;
          const manifest = await readManifest(directory);
          let seed: string | undefined;
          try {
            const inspected = inspectRun(
              { dataDir: context.dataDir },
              identity,
            );
            const runMeta = inspected.store.readRun(identity.runId);
            seed = runMeta?.meta.seed;
            inspected.store.close();
          } catch {
            seed = undefined;
          }
          items.push({
            item: runListItem({
              identity,
              ...(record === undefined ? {} : { record }),
              hasManifest: manifest !== undefined,
              hasArchive: await pathExists(join(directory, 'archive.json')),
              ...(manifest === undefined
                ? {}
                : { createdAt: manifest.createdAt }),
              ...(manifest?.rulesetId === undefined
                ? {}
                : { mode: manifest.rulesetId }),
              ...(seed === undefined ? {} : { seed }),
              ...(record === undefined
                ? {}
                : { boardEligible: isRankable(record) }),
            }),
            createdAt: manifest?.createdAt ?? '',
          });
        }
        const sorted = sortBy(
          items,
          [(entry) => entry.createdAt, 'desc'],
          (entry) => entry.item.runId,
        );
        return ok(request, {
          items: sorted
            .slice(offset, offset + limit)
            .map((entry) => entry.item),
          total: sorted.length,
        });
      },
      { query: RunsQuerySchema },
    )
    .get(
      '/api/runs/:runRef',
      async ({ request, params }: RouteContext) => {
        const { identity, directory, store } = await openRun(
          context,
          routeParam(params, 'runRef'),
        );
        try {
          const meta = store.readRun(identity.runId);
          const snapshots = store.listSnapshots(identity.runId);
          const latest = snapshots.at(-1);
          const manifest = await readManifest(directory);
          const record = (await resultRecords(context.dataDir)).get(
            identity.runId,
          );
          const storedScore = store.readRunScore(identity.runId);
          const item = runListItem({
            identity,
            ...(record === undefined ? {} : { record }),
            hasManifest: manifest !== undefined,
            hasArchive: await pathExists(join(directory, 'archive.json')),
            ...(manifest === undefined
              ? {}
              : { createdAt: manifest.createdAt }),
            ...(manifest?.rulesetId === undefined
              ? {}
              : { mode: manifest.rulesetId }),
            ...(meta?.meta.seed === undefined ? {} : { seed: meta.meta.seed }),
            ...(record === undefined
              ? {}
              : { boardEligible: isRankable(record) }),
          });
          const withStatus: RunListItem =
            meta === null ? item : { ...item, status: meta.meta.status };
          let gridStatus: RunDetail['gridStatus'];
          try {
            const grid = store.readLatestGridSnapshots(identity.runId);
            gridStatus = {
              fields: new Set(grid.map((entry) => entry.record.fieldId)).size,
              records: grid.length,
            };
          } catch {
            gridStatus = undefined;
          }
          const detail: RunDetail = {
            item: withStatus,
            ...(manifest === undefined ? {} : { manifest }),
            ...(storedScore !== null
              ? { score: scoreView(storedScore) }
              : record === undefined
                ? {}
                : { score: scoreView(record.score) }),
            ...(gridStatus === undefined ? {} : { gridStatus }),
            snapshotCount: snapshots.length,
            ...(latest === undefined
              ? {}
              : {
                  latest: {
                    tick: latest.tick,
                    day: latest.clock.day,
                    phase: latest.clock.phase,
                    stateHash: latest.stateHash,
                  },
                }),
          };
          return ok(request, detail);
        } finally {
          store.close();
        }
      },
      { params: RunRefParamsSchema },
    )
    .get(
      '/api/runs/:runRef/replay',
      async ({ request, params }: RouteContext) => {
        const url = new URL(request.url);
        const offset = queryInt(url, 'offset', {
          min: 0,
          max: Number.MAX_SAFE_INTEGER,
          fallback: 0,
        });
        const limit = queryInt(url, 'limit', {
          min: 1,
          max: MAX_REPLAY_PAGE,
          fallback: 100,
        });
        const diffFromRaw = url.searchParams.get('diffFrom');
        const diffToRaw = url.searchParams.get('diffTo');
        const { identity, store } = await openRun(
          context,
          routeParam(params, 'runRef'),
        );
        try {
          if (diffFromRaw !== null && diffToRaw !== null) {
            const all = store.listSnapshots(identity.runId);
            const fromIndex = Number(diffFromRaw);
            const toIndex = Number(diffToRaw);
            if (
              !Number.isSafeInteger(fromIndex) ||
              !Number.isSafeInteger(toIndex) ||
              fromIndex < 0 ||
              toIndex < 0 ||
              fromIndex >= all.length ||
              toIndex >= all.length
            ) {
              throw badRequest(
                'diffFrom and diffTo must be valid frame indices',
              );
            }
            const from = store.readSnapshotStates(identity.runId, {
              offset: fromIndex,
              limit: 1,
            })[0];
            const to = store.readSnapshotStates(identity.runId, {
              offset: toIndex,
              limit: 1,
            })[0];
            if (from === undefined || to === undefined) {
              throw notFound('Replay frame not found');
            }
            const diff: FrameDiffView = {
              fromTick: from.tick,
              toTick: to.tick,
              fromHash: from.stateHash,
              toHash: to.stateHash,
              sections: diffStates(from.state, to.state),
            };
            return ok(request, { diff });
          }
          const total = store.listSnapshots(identity.runId).length;
          const page = store.listSnapshots(identity.runId, { offset, limit });
          const frames: ReplayFrameView[] = page.map((entry, index) => ({
            index: offset + index,
            tick: entry.tick,
            day: entry.clock.day,
            phase: entry.clock.phase,
            ...(typeof entry.stateHash === 'string' &&
            entry.stateHash.length > 0
              ? { stateHash: entry.stateHash }
              : {
                  hashUnavailableReason:
                    'the stored snapshot has no state hash',
                }),
          }));
          const replay: ReplayPage = {
            frames,
            total,
            hasMore: offset + frames.length < total,
          };
          return ok(request, replay);
        } finally {
          store.close();
        }
      },
      { params: RunRefParamsSchema, query: ReplayQuerySchema },
    )
    .get(
      '/api/runs/:runRef/replay/state',
      async ({ request, params }: RouteContext) => {
        const url = new URL(request.url);
        const tick = queryInt(url, 'tick', {
          min: 0,
          max: Number.MAX_SAFE_INTEGER,
          fallback: 0,
        });
        const { identity, store } = await openRun(
          context,
          routeParam(params, 'runRef'),
        );
        try {
          const snapshots = store.listSnapshots(identity.runId);
          const index = snapshots.findIndex((entry) => entry.tick === tick);
          if (index < 0) throw notFound('Replay frame not found');
          const frame = store.readSnapshotStates(identity.runId, {
            offset: index,
            limit: 1,
          })[0];
          if (frame === undefined) throw notFound('Replay frame not found');
          const observation = buildObservation(frame.state, {
            catalog: context.catalog,
          });
          const view: ReplayStateView = {
            tick: frame.tick,
            day: frame.clock.day,
            phase: frame.clock.phase,
            stateHash: frame.stateHash,
            cashCents: frame.state.finance.cashCents,
            debtCents: frame.state.finance.debtCents,
            navCents: terminalNavCents(frame.state, 'completed'),
            observation,
            ledger: atOrBeforeTick(ledgerEvidence(store, identity.runId), tick),
            events: atOrBeforeTick(
              (store.listEventEvidenceWithSeq?.(identity.runId) ?? []).map(
                (row) => row.event,
              ),
              tick,
            ),
          };
          return ok(request, view);
        } finally {
          store.close();
        }
      },
      { params: RunRefParamsSchema, query: ReplayStateQuerySchema },
    )
    .get(
      '/api/runs/:runRef/timeline',
      async ({ request, params }: RouteContext) => {
        const { identity, store } = await openRun(
          context,
          routeParam(params, 'runRef'),
        );
        try {
          const entries: TimelineEntryView[] = [];
          for (const log of store.listDayLogs(identity.runId)) {
            entries.push({
              seq: log.seq,
              kind: 'day_log',
              tick: log.tick,
              day: log.day,
              phase: log.phase,
              summary: summarizePayload(log.payload),
            });
          }
          for (const row of store.listEventEvidenceWithSeq?.(identity.runId) ??
            []) {
            const event = row.event as unknown as UnknownRecord;
            const tick = event['tick'];
            entries.push({
              seq: row.seq,
              kind: 'event',
              tick: typeof tick === 'number' ? tick : 0,
              summary: String(event['kind'] ?? event['type'] ?? 'event'),
            });
          }
          entries.sort((left, right) =>
            left.tick === right.tick
              ? left.seq - right.seq
              : left.tick - right.tick,
          );
          const timeline: TimelineView = {
            entries: entries.slice(0, 1_000),
            diagnostics: [],
          };
          return ok(request, timeline);
        } finally {
          store.close();
        }
      },
      { params: RunRefParamsSchema },
    )
    .get(
      '/api/runs/:runRef/report',
      async ({ request, params }: RouteContext) => {
        const { identity, directory, store } = await openRun(
          context,
          routeParam(params, 'runRef'),
        );
        try {
          const manifest = await readManifest(directory);
          const record = (await resultRecords(context.dataDir)).get(
            identity.runId,
          );
          const storedScore = store.readRunScore(identity.runId);
          const provenance =
            record === undefined ? undefined : provenanceView(record);
          const archivePresent = await pathExists(
            join(directory, 'archive.json'),
          );
          const release = releaseInputFrom(await readReleaseArtifact());
          const validity = await validitySummaryFor(
            context,
            identity.runId,
            directory,
            store,
            manifest,
            record,
            release,
          );
          const reportSeed = store.readRun(identity.runId)?.meta.seed;
          const report: RunReportView = {
            item: runListItem({
              identity,
              ...(record === undefined ? {} : { record }),
              hasManifest: manifest !== undefined,
              hasArchive: archivePresent,
              ...(manifest === undefined
                ? {}
                : { createdAt: manifest.createdAt }),
              ...(manifest?.rulesetId === undefined
                ? {}
                : { mode: manifest.rulesetId }),
              ...(reportSeed === undefined ? {} : { seed: reportSeed }),
              ...(record === undefined
                ? {}
                : { boardEligible: isRankable(record) }),
            }),
            ...(manifest === undefined ? {} : { manifest }),
            ...(storedScore !== null
              ? { score: scoreView(storedScore) }
              : record === undefined
                ? {}
                : { score: scoreView(record.score) }),
            ...(provenance === undefined ? {} : { provenance }),
            validity,
            catalogProvenance: catalogProvenanceRegister(),
            performanceBudgets: PERFORMANCE_BUDGETS.map((budget) => ({
              label: budget.label,
              maxMs: budget.maxMs,
              description: budget.description,
              ...(budget.provisional === true ? { provisional: true } : {}),
            })),
          };
          return ok(request, report);
        } finally {
          store.close();
        }
      },
      { params: RunRefParamsSchema },
    )
    .get(
      '/api/runs/:runRef/release',
      async ({ request, params }: RouteContext) => {
        const { identity, directory, store } = await openRun(
          context,
          routeParam(params, 'runRef'),
        );
        try {
          const manifest = await readManifest(directory);
          const record = (await resultRecords(context.dataDir)).get(
            identity.runId,
          );
          const releaseReport = releaseInputFrom(await readReleaseArtifact());
          const summary = await validitySummaryFor(
            context,
            identity.runId,
            directory,
            store,
            manifest,
            record,
            releaseReport,
          );
          const release: ValidityReleaseView = buildValidityRelease(
            summary,
            releaseReport,
          );
          return ok(request, release);
        } finally {
          store.close();
        }
      },
      { params: RunRefParamsSchema },
    )
    .get(
      '/api/runs/:runRef/integrity',
      async ({ request, params }: RouteContext) => {
        const { identity, store } = await openRun(
          context,
          routeParam(params, 'runRef'),
        );
        try {
          const meta = store.readRun(identity.runId);
          const saveCursor = store.checkpointRun(identity.runId);
          const snapshots = store.listSnapshots(identity.runId);
          const start = Math.max(0, snapshots.length - MAX_COMMIT_ROWS);
          const commitRows: readonly RunCommitRowView[] = snapshots
            .slice(start)
            .map((row, index) => ({
              seq: start + index + 1,
              tick: row.tick,
              day: row.clock.day,
              yearIndex: row.clock.yearIndex,
              phase: row.clock.phase,
              stateHash: row.stateHash,
            }))
            .reverse();
          const runCatalogHash = meta?.meta.catalogHash;
          const latest = store.readLatestSnapshot(identity.runId);
          let ledger: RunLedgerView | undefined;
          if (latest !== null) {
            let balanced = true;
            try {
              assertLedgerBalanced(latest.ledger);
            } catch {
              balanced = false;
            }
            ledger = {
              trialBalance: CHART_OF_ACCOUNTS.map((account) => ({
                accountId: account.id,
                type: account.type,
                balanceCents: accountBalanceCents(latest.ledger, account.id),
              })),
              cashAccountCents: accountBalanceCents(latest.ledger, 'cash'),
              cashOnHandCents: latest.finance.cashCents,
              postingCount: latest.ledger.postings.length,
              balanced,
              closed: latest.ledger.closed === true,
              ...(latest.ledger.closedAtTick === undefined
                ? {}
                : { closedAtTick: latest.ledger.closedAtTick }),
            };
          }
          const integrity: RunIntegrityView = {
            schemaVersion: store.readSchemaVersion(),
            latestSchemaVersion: store.expectedSchemaVersion(),
            saveCursor,
            catalogBinding: {
              runCatalogHash: runCatalogHash ?? 'not recorded',
              currentCatalogHash: context.catalog.hash,
              matches: runCatalogHash === context.catalog.hash,
            },
            commitRows,
            commitTotal: snapshots.length,
            ...(ledger === undefined ? {} : { ledger }),
            ...(latest === null
              ? {}
              : { boundaryVerdicts: stateInvariantVerdicts(latest) }),
            ...(latest === null
              ? {}
              : { uniquenessChecks: stateUniquenessChecks(latest) }),
            ...(latest === null ? {} : { probeAudit: stateProbeAudit(latest) }),
            ...(meta === null
              ? { note: 'run metadata is absent from the store' }
              : runCatalogHash === undefined
                ? { note: 'the run record does not pin a catalog hash' }
                : {}),
          };
          return ok(request, integrity);
        } finally {
          store.close();
        }
      },
      { params: RunRefParamsSchema },
    )
    .get(
      '/api/runs/:runRef/transcript',
      async ({ request, params }: RouteContext) => {
        const url = new URL(request.url);
        const offset = queryInt(url, 'offset', {
          min: 0,
          max: Number.MAX_SAFE_INTEGER,
          fallback: 0,
        });
        const limit = queryInt(url, 'limit', {
          min: 1,
          max: MAX_TRANSCRIPT_PAGE,
          fallback: 50,
        });
        const { identity, store } = await openRun(
          context,
          routeParam(params, 'runRef'),
        );
        try {
          const all = store.listTranscriptEntries(identity.runId);
          const providerTurns = store.listProviderTurns(identity.runId);
          const entries: TranscriptEntryView[] = all
            .slice(offset, offset + limit)
            .map((entry) => ({
              seq: entry.seq,
              tick: entry.tick,
              phase: entry.phase,
              round: entry.round,
              toolCalls: [...entry.toolCalls],
              errorCode: entry.errorCode,
              ...(entry.deltas === undefined
                ? {}
                : {
                    deltas: entry.deltas.map((delta) => ({
                      key: delta.key,
                      label: delta.label,
                      ...(delta.before === undefined
                        ? {}
                        : { before: delta.before }),
                      ...(delta.after === undefined
                        ? {}
                        : { after: delta.after }),
                      ...(delta.delta === undefined
                        ? {}
                        : { delta: delta.delta }),
                      ...(delta.unit === undefined ? {} : { unit: delta.unit }),
                    })),
                  }),
            }));
          const promptBudget = promptBudgetView(providerTurns);
          const transcript: TranscriptView = {
            entries,
            total: all.length,
            providerTurnCount: providerTurns.length,
            ...(promptBudget === undefined ? {} : { promptBudget }),
          };
          return ok(request, transcript);
        } finally {
          store.close();
        }
      },
      { params: RunRefParamsSchema },
    )
    .post(
      '/api/runs/:runRef/verify',
      async ({ request, params }: RouteContext) => {
        const { identity, directory, store } = await openRun(
          context,
          routeParam(params, 'runRef'),
        );
        try {
          const latest = store.readLatestSnapshot(identity.runId);
          const manifestOk =
            latest === null
              ? false
              : await verifyRunManifest(
                  directory,
                  identity.runId,
                  latest,
                  context.catalog.hash,
                );
          const hasArchive = await pathExists(join(directory, 'archive.json'));
          const archiveOk = hasArchive
            ? await verifyRunArchiveManifest(directory, identity.runId)
            : null;
          let stateInvariants:
            | { ok: boolean; error?: string; basis: 'latest-snapshot' }
            | undefined;
          if (latest !== null) {
            try {
              assertStateInvariants(latest, {
                grainHandling: context.catalog.grainHandling,
              });
              stateInvariants = { ok: true, basis: 'latest-snapshot' };
            } catch (error) {
              stateInvariants = {
                ok: false,
                error: error instanceof Error ? error.message : String(error),
                basis: 'latest-snapshot',
              };
            }
          }
          return ok(request, {
            ok:
              manifestOk &&
              archiveOk !== false &&
              (stateInvariants?.ok ?? false),
            checks: {
              manifest: manifestOk,
              archive: archiveOk,
              stateHash: latest === null ? null : canonicalHash(latest),
            },
            ...(stateInvariants === undefined ? {} : { stateInvariants }),
            ...(latest === null
              ? {}
              : { boundaries: stateInvariantVerdicts(latest) }),
            ...(latest === null ? {} : { probeAudit: stateProbeAudit(latest) }),
          });
        } finally {
          store.close();
        }
      },
      { params: RunRefParamsSchema },
    )
    .post(
      '/api/runs/:runRef/mismatch-report',
      async ({ request, params }: RouteContext) => {
        const { identity, store } = await openRun(
          context,
          routeParam(params, 'runRef'),
        );
        try {
          let body: UnknownRecord = {};
          try {
            const parsed: unknown = await request.json();
            if (
              typeof parsed === 'object' &&
              parsed !== null &&
              !Array.isArray(parsed)
            ) {
              body = parsed as UnknownRecord;
            }
          } catch {
            body = {};
          }
          const findingId =
            typeof body['findingId'] === 'string'
              ? body['findingId']
              : undefined;
          const title =
            typeof body['title'] === 'string' ? body['title'] : undefined;
          const detail =
            typeof body['detail'] === 'string' ? body['detail'] : undefined;
          const receiptId = `MISMATCH-${randomUUID()}`;
          const receipt = {
            receiptId,
            runId: identity.runId,
            ...(findingId === undefined ? {} : { findingId }),
            ...(title === undefined ? {} : { title }),
            ...(detail === undefined ? {} : { detail }),
            reportedAt: new Date().toISOString(),
          };
          const reportDir = join(
            context.dataDir,
            'mismatch-reports',
            identity.provider,
            identity.modelKey,
            identity.runId,
          );
          await mkdir(reportDir, { recursive: true });
          await writeFile(
            join(reportDir, `${receiptId}.json`),
            `${JSON.stringify(receipt, null, 2)}\n`,
            'utf8',
          );
          return ok(request, receipt);
        } finally {
          store.close();
        }
      },
      { params: RunRefParamsSchema },
    )
    .get(
      '/api/compare',
      async ({ request }: RequestContext) => {
        const url = new URL(request.url);
        const left = queryString(url, 'left', { maxLength: 1024 });
        const right = queryString(url, 'right', { maxLength: 1024 });
        if (left === undefined || right === undefined) {
          throw badRequest('left and right run references are required');
        }
        const [leftSide, rightSide] = await Promise.all([
          loadCompareSide(context, left),
          loadCompareSide(context, right),
        ]);
        const days = pipe(
          [...leftSide.byDay.keys(), ...rightSide.byDay.keys()],
          unique(),
          sort((a, b) => a - b),
          take(3_650),
        );
        const series: CompareSeriesPoint[] = days.map((day) => {
          const leftPoint = leftSide.byDay.get(day);
          const rightPoint = rightSide.byDay.get(day);
          return {
            day,
            ...(leftPoint === undefined
              ? {}
              : {
                  leftNavCents: leftPoint.navCents,
                  leftCashCents: leftPoint.cashCents,
                }),
            ...(rightPoint === undefined
              ? {}
              : {
                  rightNavCents: rightPoint.navCents,
                  rightCashCents: rightPoint.cashCents,
                }),
          };
        });
        const view: CompareView = {
          left: leftSide.header,
          right: rightSide.header,
          sameSeed:
            leftSide.seed === undefined || rightSide.seed === undefined
              ? null
              : leftSide.seed === rightSide.seed,
          sameRuleset:
            leftSide.header.rulesetId === undefined ||
            rightSide.header.rulesetId === undefined
              ? null
              : leftSide.header.rulesetId === rightSide.header.rulesetId,
          series,
        };
        return ok(request, view);
      },
      { query: CompareQuerySchema },
    );
}
