/**
 * Seed-1 probe (stage 1 / tool exposure): is get_observation registered,
 * provider-visible, dispatcher-routed, and does its published schema admit
 * `mode: 'delta'`?
 * Run: bun prompt_results/agent-extra-readiness/observability/observation-delta-integrity/probes/probe-01-tool-exposure.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import { observationModeFromArgs } from '../../../../../src/farmbench/runner/dispatcher-transcript.ts';
import {
  exportToolSchemas,
  findTool,
  providerVisibleTools,
} from '../../../../../src/farmbench/tools/registry.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);

const tool = findTool('get_observation');
const visible = providerVisibleTools().some((entry) => entry.name === 'get_observation');
const schema = exportToolSchemas().find((entry) => entry.name === 'get_observation');
const declaredKeys = Object.keys(
  (schema?.inputSchema as { properties?: Record<string, unknown> } | undefined)?.properties ?? {},
).sort();

const full = await invokeTool(session, 'get_observation', {});
const deltaFirst = await invokeTool(session, 'get_observation', { mode: 'delta' });
const invalidMode = await invokeTool(session, 'get_observation', { mode: 'bogus' });

console.log(JSON.stringify({
  seed,
  registry: {
    registered: tool !== undefined,
    providerVisible: visible,
    phase: tool?.phase ?? null,
    readOnly: tool?.readOnly ?? null,
    declaredInputKeys: declaredKeys,
    schemaAdmitsMode: declaredKeys.includes('mode'),
  },
  modeParser: {
    delta: observationModeFromArgs({ mode: 'delta' }),
    full: observationModeFromArgs({}),
    bogus: observationModeFromArgs({ mode: 'bogus' }),
  },
  dispatcher: {
    full: { ok: full.ok, code: full.code, hasNoticeCount: typeof (full.data as any)?.noticeCount === 'number' },
    deltaAccepted: { ok: deltaFirst.ok, code: deltaFirst.code, keys: Object.keys((deltaFirst.data as any) ?? {}) },
    bogusMode: { ok: invalidMode.ok, code: invalidMode.code },
  },
}, null, 2));
