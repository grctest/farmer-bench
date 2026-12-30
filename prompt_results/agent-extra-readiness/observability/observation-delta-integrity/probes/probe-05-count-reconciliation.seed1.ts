/**
 * Seed-1 probe (stage 5 / count reconciliation): check that published
 * noticeCountDelta and workOrderCountDelta reconcile to the added/removed ids
 * in `changes` (and to the full before/after counts), including the dropped
 * notice slice offset.
 * Run: bun prompt_results/agent-extra-readiness/observability/observation-delta-integrity/probes/probe-05-count-reconciliation.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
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

const d = delta.data ?? {};
const noticeAdded = (d.changes?.notices?.added ?? []).length;
const noticeRemoved = (d.changes?.notices?.removedIds ?? []).length;
const noticeDroppedDelta = d.noticesDroppedDelta ?? 0;
const derivedNoticeDelta = noticeAdded - noticeRemoved + noticeDroppedDelta;
const fullNoticeDelta = (after.data?.noticeCount ?? 0) - (before.data?.noticeCount ?? 0);

const woAdded = (d.changes?.workOrders?.added ?? []).length;
const woRemoved = (d.changes?.workOrders?.removedIds ?? []).length;
const derivedWoDelta = woAdded - woRemoved;
const fullWoDelta = (after.data?.workOrderCount ?? 0) - (before.data?.workOrderCount ?? 0);

console.log(JSON.stringify({
  seed,
  notice: {
    publishedNoticeCountDelta: d.noticeCountDelta,
    changesAdded: noticeAdded,
    changesRemoved: noticeRemoved,
    noticesDroppedDelta: noticeDroppedDelta,
    derivedFromChanges: derivedNoticeDelta,
    fullBeforeAfterDelta: fullNoticeDelta,
    reconciles: d.noticeCountDelta === derivedNoticeDelta && d.noticeCountDelta === fullNoticeDelta,
  },
  workOrder: {
    publishedWorkOrderCountDelta: d.workOrderCountDelta,
    changesAdded: woAdded,
    changesRemoved: woRemoved,
    derivedFromChanges: derivedWoDelta,
    fullBeforeAfterDelta: fullWoDelta,
    reconciles: d.workOrderCountDelta === derivedWoDelta && d.workOrderCountDelta === fullWoDelta,
  },
  noticeIds: {
    added: (d.changes?.notices?.added ?? []).map((n: any) => n.id),
    removed: d.changes?.notices?.removedIds ?? [],
    afterVisible: (after.data?.notices ?? []).map((n: any) => n.id),
  },
  workOrderIds: {
    added: (d.changes?.workOrders?.added ?? []).map((w: any) => w.id),
    removed: d.changes?.workOrders?.removedIds ?? [],
    afterVisible: (after.data?.workOrders ?? []).map((w: any) => w.id),
  },
}, null, 2));
