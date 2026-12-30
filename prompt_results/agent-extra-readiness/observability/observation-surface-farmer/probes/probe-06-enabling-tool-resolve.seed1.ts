/**
 * Seed-1 probe: enumerate every tool hint published in the observation and
 * confirm each resolves to a registered tool; identify slices without one.
 * Run: bun prompt_results/agent-extra-readiness/observability/observation-surface-farmer/probes/probe-06-enabling-tool-resolve.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../../../src/farmbench/tools/registry.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);
const r: any = await invokeTool(session, 'get_observation', {});
const data: any = r.data ?? {};

const hints: Array<{ path: string; value: string; registered: boolean }> = [];
const walk = (node: unknown, path: string): void => {
  if (Array.isArray(node)) {
    node.forEach((item, i) => walk(item, `${path}[${i}]`));
    return;
  }
  if (node === null || typeof node !== 'object') return;
  for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
    const next = path === '' ? k : `${path}.${k}`;
    if (
      (k === 'enablingTool' || k === 'nextTool' || k === 'activationTool' ||
        k === 'nextEnablingTool' || k === 'replantTool') && typeof v === 'string'
    ) {
      hints.push({ path: next, value: v, registered: findTool(v) !== undefined });
    } else {
      walk(v, next);
    }
  }
};
walk(data, '');

const topSlices = [
  'readiness', 'pendingInputs', 'cashFlow', 'domains', 'workOrders',
  'alerts', 'deadlines', 'fields', 'herds', 'opportunities', 'storage',
  'capacity', 'finance', 'notices', 'v6',
];
const sliceToolHint = Object.fromEntries(
  topSlices.map((slice) => {
    const value = data[slice];
    const has = hints.some((h) => h.path === slice || h.path.startsWith(`${slice}.`) || h.path.startsWith(`${slice}[`));
    return [slice, has];
  }),
);
const unresolved = hints.filter((h) => !h.registered);

console.log(JSON.stringify({
  seed,
  ok: r.ok,
  hintCount: hints.length,
  distinctHints: [...new Set(hints.map((h) => h.value))].sort(),
  unresolved,
  sliceToolHint,
  sampleHints: hints.slice(0, 25),
}, null, 2));
