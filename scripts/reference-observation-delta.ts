/** Publishes the seed-1 observation-delta reference (scripted direct route, mode:delta). */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import { createRun } from '../src/farmbench/engine/facade.ts';
import { createSession } from '../src/farmbench/runner/dispatcher.ts';
import { invokeDirectTool } from '../src/farmbench/runner/scripted.ts';

const SEED = '1';
const OUTPUT = join(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  'docs',
  'reference',
  'observation-delta-seed1.json',
);

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: SEED, catalog });
const session = createSession(run);
const baseline = invokeDirectTool(session, 'get_observation', {});
if (!baseline.ok) {
  throw new Error(`baseline get_observation failed: ${baseline.code}`);
}
const action = invokeDirectTool(session, 'order_input', {
  product: 'seed-corn',
  quantity: 400,
});
if (!action.ok && action.code !== 'PARTIAL_FILL') {
  throw new Error(`order_input failed: ${action.code}`);
}
const workOrder = invokeDirectTool(session, 'start_work_order', {
  fieldId: 'F-001',
  operation: 'till',
});
if (!workOrder.ok) {
  throw new Error(`start_work_order failed: ${workOrder.code}`);
}
const delta = invokeDirectTool(session, 'get_observation', { mode: 'delta' });
if (!delta.ok) {
  throw new Error(`delta get_observation failed: ${delta.code}`);
}
const deltaData = delta.data as {
  readonly fromTick?: number;
  readonly toTick?: number;
  readonly noticeCountDelta?: number;
  readonly workOrderCountDelta?: number;
  readonly financeDelta?: { readonly cashCents?: number };
  readonly noticesAddedBeyondCap?: readonly { readonly id: string }[];
  readonly noticesEvictedIds?: readonly string[];
  readonly changes?: {
    readonly postings?: {
      readonly added: readonly {
        readonly memo?: string;
        readonly entries: readonly {
          readonly accountId: string;
          readonly direction: string;
          readonly amountCents: number;
        }[];
      }[];
    };
    readonly notices?: { readonly added: readonly { readonly id: string }[] };
  };
};
const baselineData = baseline.data as {
  readonly noticeCount: number;
  readonly workOrderCount: number;
  readonly finance: { readonly cashCents: number };
};
const postingCash = (
  deltaData.changes?.postings?.added.flatMap((posting) =>
    posting.entries
      .filter((entry) => entry.accountId === 'cash')
      .map((entry) =>
        entry.direction === 'credit' ? -entry.amountCents : entry.amountCents,
      ),
  ) ?? []
).reduce((total, amount) => total + amount, 0);
const cashDelta = deltaData.financeDelta?.cashCents;
const artifact = {
  kind: 'observation-delta-reference',
  schemaVersion: 1,
  driver: 'scripted_direct_tool',
  seed: SEED,
  action: {
    tool: 'order_input',
    args: { product: 'seed-corn', quantity: 400 },
    code: action.code,
  },
  baseline: {
    noticeCount: baselineData.noticeCount,
    workOrderCount: baselineData.workOrderCount,
    cashCents: baselineData.finance.cashCents,
  },
  delta: {
    isDeltaPayload: deltaData.fromTick !== undefined,
    fromTick: deltaData.fromTick,
    toTick: deltaData.toTick,
    noticeCountDelta: deltaData.noticeCountDelta ?? 0,
    workOrderCountDelta: deltaData.workOrderCountDelta ?? 0,
    financeDelta: deltaData.financeDelta ?? {},
    postedCashCents: postingCash,
    noticesAdded:
      deltaData.changes?.notices?.added.map((notice) => notice.id) ?? [],
    noticesAddedBeyondCap:
      deltaData.noticesAddedBeyondCap?.map((notice) => notice.id) ?? [],
    noticesEvictedIds: deltaData.noticesEvictedIds ?? [],
  },
  checks: {
    deltaPayload: deltaData.fromTick !== undefined,
    cashDeltaMatchesPosting: cashDelta === postingCash,
  },
};

mkdirSync(dirname(OUTPUT), { recursive: true });
writeFileSync(OUTPUT, `${JSON.stringify(artifact, null, 2)}\n`);
console.log(
  `wrote ${OUTPUT} (noticeCountDelta=${artifact.delta.noticeCountDelta}, cashDelta=${cashDelta ?? 0}, reconciles=${artifact.checks.cashDeltaMatchesPosting})`,
);
