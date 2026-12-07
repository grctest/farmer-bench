import { join } from 'node:path';
import { Elysia } from 'elysia';
import {
  buildObservation,
  canonicalHash,
  type FarmState,
  inspectRun,
  loadRunResultRecords,
  type RunResultRecord,
  terminalNavCents,
  verifyRunArchiveManifest,
  verifyRunManifest,
} from '../benchmark.ts';
import type { ServerContext } from '../context.ts';
import { badRequest, isMissingFile, notFound, ok } from '../errors.ts';
import {
  assertRealPathContained,
  decodeRunRef,
  listRunIdentities,
  pathExists,
  readJsonFile,
  resolveRunDirectory,
} from '../paths.ts';
import {
  type FrameDiffSection,
  type FrameDiffView,
  type ReplayFrameView,
  type ReplayPage,
  type ReplayStateView,
  type RunDetail,
  type RunListItem,
  type RunReportView,
  type TimelineEntryView,
  type TimelineView,
  type TranscriptEntryView,
  type TranscriptView,
} from '../protocol.ts';
import type { RequestContext, RouteContext } from '../http.ts';
import { routeParam } from '../http.ts';
import { queryInt, queryString } from '../request.ts';
import {
  manifestView,
  provenanceView,
  runListItem,
  scoreView,
} from '../redact.ts';

const MAX_RUNS_PAGE = 200;
const MAX_REPLAY_PAGE = 500;
const MAX_TRANSCRIPT_PAGE = 200;
const MAX_EVIDENCE_ROWS = 200;

async function resultRecords(dataDir: string): Promise<Map<string, RunResultRecord>> {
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
  const record = raw as Record<string, unknown>;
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
      const rowTick = (row as Record<string, unknown>)['tick'];
      return typeof rowTick !== 'number' || rowTick <= tick;
    })
    .slice(-MAX_EVIDENCE_ROWS);
}

function summarizePayload(payload: string): string {
  try {
    const parsed: unknown = JSON.parse(payload);
    if (typeof parsed !== 'object' || parsed === null) return payload.slice(0, 200);
    const record = parsed as Record<string, unknown>;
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
    { section: 'clock', select: (state) => state.clock, summary: () => 'changed' },
    {
      section: 'finance',
      select: (state) => state.finance,
      summary: (_before, _after, left, right) =>
        `cash ${left.finance.cashCents} -> ${right.finance.cashCents}; debt ${left.finance.debtCents} -> ${right.finance.debtCents}`,
    },
    { section: 'fields', select: (state) => state.fields, summary: arraySummary },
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
    { section: 'events', select: (state) => state.events, summary: arraySummary },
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

export function createRunRoutes(context: ServerContext) {
  return new Elysia({ name: 'run-routes' })
    .get('/api/runs', async ({ request }: RequestContext) => {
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
        if (provider !== undefined && identity.provider !== provider) continue;
        const record = records.get(identity.runId);
        if (outcome !== undefined && record?.score.outcome !== outcome) continue;
        if (seasonId !== undefined && record?.seasonId !== seasonId) continue;
        const manifest = await readManifest(directory);
        items.push({
          item: runListItem({
            identity,
            ...(record === undefined ? {} : { record }),
            hasManifest: manifest !== undefined,
            hasArchive: await pathExists(join(directory, 'archive.json')),
            ...(manifest === undefined ? {} : { createdAt: manifest.createdAt }),
          }),
          createdAt: manifest?.createdAt ?? '',
        });
      }
      items.sort((left, right) =>
        left.createdAt < right.createdAt
          ? 1
          : left.createdAt > right.createdAt
            ? -1
            : left.item.runId.localeCompare(right.item.runId),
      );
      return ok(request, {
        items: items.slice(offset, offset + limit).map((entry) => entry.item),
        total: items.length,
      });
    })
    .get('/api/runs/:runRef', async ({ request, params }: RouteContext) => {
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
          ...(manifest === undefined ? {} : { createdAt: manifest.createdAt }),
        });
        const withStatus: RunListItem =
          meta === null
            ? item
            : { ...item, status: meta.meta.status };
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
    })
    .get('/api/runs/:runRef/replay', async ({ request, params }: RouteContext) => {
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
      const { identity, store } = await openRun(context, routeParam(params, 'runRef'));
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
            throw badRequest('diffFrom and diffTo must be valid frame indices');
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
          stateHash: entry.stateHash,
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
    })
    .get('/api/runs/:runRef/replay/state', async ({ request, params }: RouteContext) => {
      const url = new URL(request.url);
      const tick = queryInt(url, 'tick', {
        min: 0,
        max: Number.MAX_SAFE_INTEGER,
        fallback: 0,
      });
      const { identity, store } = await openRun(context, routeParam(params, 'runRef'));
      try {
        const snapshots = store.listSnapshots(identity.runId);
        const index = snapshots.findIndex((entry) => entry.tick === tick);
        if (index < 0) throw notFound('Replay frame not found');
        const frame = store.readSnapshotStates(identity.runId, {
          offset: index,
          limit: 1,
        })[0];
        if (frame === undefined) throw notFound('Replay frame not found');
        const observation = buildObservation(frame.state);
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
    })
    .get('/api/runs/:runRef/timeline', async ({ request, params }: RouteContext) => {
      const { identity, store } = await openRun(context, routeParam(params, 'runRef'));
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
          const event = row.event as unknown as Record<string, unknown>;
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
    })
    .get('/api/runs/:runRef/report', async ({ request, params }: RouteContext) => {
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
        const report: RunReportView = {
          item: runListItem({
            identity,
            ...(record === undefined ? {} : { record }),
            hasManifest: manifest !== undefined,
            hasArchive: await pathExists(join(directory, 'archive.json')),
            ...(manifest === undefined
              ? {}
              : { createdAt: manifest.createdAt }),
          }),
          ...(manifest === undefined ? {} : { manifest }),
          ...(storedScore !== null
            ? { score: scoreView(storedScore) }
            : record === undefined
              ? {}
              : { score: scoreView(record.score) }),
          ...(provenance === undefined ? {} : { provenance }),
        };
        return ok(request, report);
      } finally {
        store.close();
      }
    })
    .get('/api/runs/:runRef/transcript', async ({ request, params }: RouteContext) => {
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
      const { identity, store } = await openRun(context, routeParam(params, 'runRef'));
      try {
        const all = store.listTranscriptEntries(identity.runId);
        const entries: TranscriptEntryView[] = all
          .slice(offset, offset + limit)
          .map((entry) => ({
            seq: entry.seq,
            tick: entry.tick,
            phase: entry.phase,
            round: entry.round,
            toolCalls: [...entry.toolCalls],
            errorCode: entry.errorCode,
          }));
        const transcript: TranscriptView = {
          entries,
          total: all.length,
          providerTurnCount: store.listProviderTurns(identity.runId).length,
        };
        return ok(request, transcript);
      } finally {
        store.close();
      }
    })
    .post('/api/runs/:runRef/verify', async ({ request, params }: RouteContext) => {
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
        return ok(request, {
          ok: manifestOk && archiveOk !== false,
          checks: {
            manifest: manifestOk,
            archive: archiveOk,
            stateHash: latest === null ? null : canonicalHash(latest),
          },
        });
      } finally {
        store.close();
      }
    });
}
