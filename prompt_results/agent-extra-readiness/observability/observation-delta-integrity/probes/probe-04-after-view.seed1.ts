/**
 * Seed-1 probe (stage 4 / after view): capture the baseline full observation,
 * mutate via order_input + start_work_order, then read get_observation with
 * mode:'delta' on the same day/phase and check the returned payload is a
 * delta (not a full view). Captures the full after observation for offline
 * reconciliation.
 * Run: bun prompt_results/agent-extra-readiness/observability/observation-delta-integrity/probes/probe-04-after-view.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { observationDelta } from '../../../../../src/farmbench/engine/observe.ts';
import {
  createSession,
  invokeTool,
  sessionState,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);

const before: any = await invokeTool(session, 'get_observation', {});
await invokeTool(session, 'order_input', { product: 'seed-corn', quantity: 400 });
await invokeTool(session, 'start_work_order', { fieldId: 'F-001', operation: 'till' });

const delta: any = await invokeTool(session, 'get_observation', { mode: 'delta' });
const after: any = await invokeTool(session, 'get_observation', {});
const clock = sessionState(session).clock;

const isDeltaPayload = delta.data !== undefined &&
  'fromTick' in delta.data &&
  !('notices' in delta.data) &&
  !('finance' in delta.data);

// Offline parity: recompute the delta from the two full dispatcher views.
const offline: any = observationDelta(before.data, after.data);
const d = delta.data ?? {};

console.log(JSON.stringify({
  seed,
  clock: { yearIndex: clock.yearIndex, day: clock.day, phase: clock.phase },
  deltaRead: {
    ok: delta.ok,
    code: delta.code,
    isDeltaPayload,
    topLevelKeys: Object.keys(d),
    fromTick: d.fromTick,
    toTick: d.toTick,
    noticeCountDelta: d.noticeCountDelta,
    workOrderCountDelta: d.workOrderCountDelta,
    noticesDropped: d.noticesDropped ?? null,
    noticesDroppedDelta: d.noticesDroppedDelta ?? null,
    financeDelta: d.financeDelta,
    changesKeys: Object.keys(d.changes ?? {}),
    addedNotices: (d.changes?.notices?.added ?? []).map((n: any) => n.id),
    changedNotices: (d.changes?.notices?.changed ?? []).map((n: any) => n.id),
    removedNoticeIds: d.changes?.notices?.removedIds ?? [],
    addedWorkOrders: (d.changes?.workOrders?.added ?? []).map((w: any) => w.id),
    changedWorkOrders: (d.changes?.workOrders?.changed ?? []).map((w: any) => w.id),
    removedWorkOrderIds: d.changes?.workOrders?.removedIds ?? [],
  },
  fullAfter: {
    noticeCount: after.data?.noticeCount,
    workOrderCount: after.data?.workOrderCount,
    cashCents: after.data?.finance?.cashCents,
    navCents: after.data?.finance?.navCents,
  },
  offlineDelta: {
    noticeCountDelta: offline.noticeCountDelta ?? null,
    workOrderCountDelta: offline.workOrderCountDelta ?? null,
    financeDelta: offline.financeDelta ?? null,
    matchesDispatcher: JSON.stringify(offline.noticeCountDelta) === JSON.stringify(d.noticeCountDelta) &&
      JSON.stringify(offline.workOrderCountDelta) === JSON.stringify(d.workOrderCountDelta) &&
      JSON.stringify(offline.financeDelta) === JSON.stringify(d.financeDelta),
  },
}, null, 2));
