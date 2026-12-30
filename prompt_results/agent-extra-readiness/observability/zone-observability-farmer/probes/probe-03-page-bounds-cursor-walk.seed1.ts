/**
 * Seed-1 probe: OBS_PAGE_MAX/pagingError bounds, paginate clamping and a full
 * cursor walk over a large zone cell set (exactly once, stable order).
 * Run: bun prompt_results/agent-extra-readiness/observability/zone-observability-farmer/probes/probe-03-page-bounds-cursor-walk.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  OBS_PAGE_MAX,
  paginate,
  pagingError,
} from '../../../../../src/farmbench/engine/zone-observability.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1', catalog });
const base: any = run.state;
const field = base.fields[0];
const zoneId = field.zones[0].id;

// 1) Direct bounds checks on the published helpers.
const direct = {
  obsPageMax: OBS_PAGE_MAX,
  clampLimit100: paginate(Array.from({ length: 60 }, (_, i) => i), 0, 100).limit,
  clampLimitZero: paginate(Array.from({ length: 60 }, (_, i) => i), 0, 0).limit,
  resetNegativeCursor: paginate([1, 2, 3], -5, 10),
  resetCursorPastEnd: paginate([1, 2, 3], 10, 10),
  pagingErrorLimit30: pagingError(0, 30),
  pagingErrorLimit0: pagingError(0, 0),
  pagingErrorCursorNeg: pagingError(-1, 5),
  pagingErrorCursorFloat: pagingError(1.5, 5),
  pagingErrorOk: pagingError(0, 25),
};

// 2) Tool-level bounds through the dispatcher.
const session = createSession(run);
const boundCalls: Record<string, any> = {};
for (const [label, args] of [
  ['limit30', { fieldId: field.id, zoneId, limit: 30 }],
  ['limit0', { fieldId: field.id, zoneId, limit: 0 }],
  ['cursorNeg', { fieldId: field.id, zoneId, cursor: -1 }],
  ['limit25', { fieldId: field.id, zoneId, limit: 25 }],
] as const) {
  const res: any = await invokeTool(session, 'get_zone_detail', args as any);
  boundCalls[label] = { ok: res.ok, code: res.code, cursorReset: res.data?.cursorReset ?? null };
}

// 3) Full cursor walk over a synthetic 4,000-cell field (2,000 cells per zone).
const walkField = {
  ...field,
  gridRef: {
    fieldId: field.id,
    cellM: 1,
    originEastingM: 0,
    originNorthingM: 0,
    widthCells: 100,
    heightCells: 40,
    chunkCells: 64,
  },
};
const walkRun = { ...run, state: { ...base, fields: [walkField] } };
const walkSession = createSession(walkRun as any);
const seen: number[] = [];
const order: number[] = [];
let cursor: number | null = 0;
let pages = 0;
let auditComplete: boolean | null = null;
let auditTotal: number | null = null;
let auditDuplicate: boolean | null = null;
while (cursor !== null && pages < 5000) {
  const res: any = await invokeTool(walkSession, 'get_zone_detail', {
    fieldId: field.id,
    zoneId,
    cursor,
    limit: 25,
  });
  if (res.code !== 'OK') throw new Error(`walk failed: ${res.code}`);
  pages += 1;
  if (pages === 1) {
    auditComplete = res.data.pageAudit.complete;
    auditTotal = res.data.pageAudit.cellsTotal;
    auditDuplicate = res.data.pageAudit.duplicate;
  }
  for (const row of res.data.cells) {
    seen.push(row.cellIdx);
    order.push(row.cellIdx);
  }
  cursor = res.data.nextCursor;
}
const unique = new Set(seen);
const sortedAscending = order.every((v, i) => i === 0 || order[i - 1] < v);
console.log(JSON.stringify({
  direct,
  boundCalls,
  walk: {
    pages,
    cellsSeen: seen.length,
    uniqueCells: unique.size,
    first: order[0],
    last: order.at(-1),
    sortedStrictlyAscending: sortedAscending,
    min: Math.min(...seen),
    max: Math.max(...seen),
    pageAudit: { complete: auditComplete, cellsTotal: auditTotal, duplicate: auditDuplicate },
  },
}, null, 2));
