/**
 * Seed-1 probe (post-fix): verify the capped notice slice separates cap
 * evictions from resolutions and surfaces additions hidden by the cap, both
 * through `buildObservation`+`observationDelta` and the dispatcher delta route.
 * Run: bun prompt_results/agent-extra-readiness/observability/observation-delta-integrity/probes/probe-09-cap-reconciliation.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  buildObservation,
  type ObservationDelta,
  observationDelta,
} from '../../../../../src/farmbench/engine/observe.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const synthetic = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    id: `N-${String(index + 1).padStart(3, '0')}`,
    day: 1,
    yearIndex: 0,
    phase: 'morning' as const,
    code: 'CAP_PROBE',
    message: `synthetic passive notice ${index + 1}`,
  }));

const run = await createRun({ seed, catalog });
const base = run.state;
const before = buildObservation({ ...base, notices: synthetic(105) } as never);
const appended = buildObservation({
  ...base,
  notices: [
    ...synthetic(105),
    {
      id: 'N-106',
      day: 1,
      yearIndex: 0,
      phase: 'morning' as const,
      code: 'CAP_PROBE',
      message: 'appended notice',
    },
  ],
} as never);
const prepended = buildObservation({
  ...base,
  notices: [
    {
      id: 'A-000',
      day: 1,
      yearIndex: 0,
      phase: 'morning' as const,
      code: 'CAP_PROBE',
      message: 'prepended notice',
    },
    ...synthetic(105),
  ],
} as never);
const appendDelta = observationDelta(before, appended) as ObservationDelta;
const prependDelta = observationDelta(before, prepended) as ObservationDelta;

const summarize = (delta: ObservationDelta) => {
  const added = delta.changes?.notices?.added.length ?? 0;
  const removed = delta.changes?.notices?.removedIds.length ?? 0;
  const evicted = delta.changes?.notices?.evictedIds?.length ?? 0;
  return {
    noticeCountDelta: delta.noticeCountDelta ?? 0,
    noticesDroppedDelta: delta.noticesDroppedDelta ?? 0,
    added: delta.changes?.notices?.added.map((notice) => notice.id) ?? [],
    removedIds: delta.changes?.notices?.removedIds ?? [],
    evictedIds: delta.changes?.notices?.evictedIds ?? [],
    noticesEvictedDelta: delta.noticesEvictedDelta ?? null,
    noticesAddedBeyondCap:
      delta.noticesAddedBeyondCap?.map((notice) => notice.id) ?? [],
    reconciles:
      (delta.noticeCountDelta ?? 0) ===
      added - removed - evicted + (delta.noticesDroppedDelta ?? 0),
  };
};

// Dispatcher route: ensure the full-notice index survives round telemetry wrapping.
const dispatchRun = await createRun({ seed, catalog });
const session = createSession(dispatchRun);
(session.run as { state: unknown }).state = {
  ...session.run.state,
  notices: synthetic(105),
};
await invokeTool(session, 'get_observation', {});
(session.run as { state: unknown }).state = {
  ...session.run.state,
  notices: [
    ...(session.run.state as { notices: readonly unknown[] }).notices,
    {
      id: 'N-106',
      day: 1,
      yearIndex: 0,
      phase: 'morning',
      code: 'CAP_PROBE',
      message: 'appended notice',
    },
  ],
};
const dispatcherDelta = await invokeTool(session, 'get_observation', {
  mode: 'delta',
});

console.log(
  JSON.stringify(
    {
      seed,
      appendHiddenByCap: summarize(appendDelta),
      prependEvictsVisible: summarize(prependDelta),
      dispatcherAppendHiddenByCap: {
        ok: dispatcherDelta.ok,
        noticesAddedBeyondCap:
          (dispatcherDelta.data as ObservationDelta).noticesAddedBeyondCap?.map(
            (notice) => notice.id,
          ) ?? [],
      },
    },
    null,
    2,
  ),
);
