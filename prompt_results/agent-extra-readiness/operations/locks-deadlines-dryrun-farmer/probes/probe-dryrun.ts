/**
 * Probe C: dry-run wrapper safety, schema gating, and schema mismatch.
 *   bun agent-extra-readiness/operations/locks-deadlines-dryrun-farmer/probes/probe-dryrun.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { canonicalHash } from '../../../../src/farmbench/core/canonical.ts';
import { TOOL_REGISTRY, toolAcceptsDryRun, findTool } from '../../../../src/farmbench/tools/registry.ts';
import { invokeDryRun, withDryRun } from '../../../../src/farmbench/tools/dry-run.ts';

const out: Record<string, unknown> = { seed: '1' };
const accepted = TOOL_REGISTRY.filter((t) => toolAcceptsDryRun(t.name));
const missing = accepted.filter(
  (t) => (t.inputSchema?.properties as any)?.['dry_run'] === undefined,
);
out.schemaAudit = {
  totalTools: TOOL_REGISTRY.length,
  acceptsDryRun: accepted.length,
  missingDryRunInSchema: missing.length,
  missingHandWrittenClosed: missing
    .filter((t) => t.inputSchemaGenerated !== true)
    .map((t) => ({ name: t.name, domain: t.domain, closed: t.inputSchema?.additionalProperties === false })),
};

const run = await createRun({ seed: '1' });
const session = createSession(run);
const before = canonicalHash(session.run.state);
const direct = invokeDryRun(findTool('plant_field')!, session.run.state,
  { fieldId: 'F-001', cropId: 'corn', seedUnits: 100 }, { seed: '1', catalog: run.catalog });
out.directPreview = {
  dryRun: (direct.data as any)?.dryRun, code: direct.code,
  stateChanged: (direct.data as any)?.stateChanged,
  previewChanges: (direct.data as any)?.previewChanges,
  returnedStateIsInput: direct.state === session.run.state,
  liveHashUnchanged: canonicalHash(session.run.state) === before,
};
const preview = await invokeTool(session, 'plant_field',
  { fieldId: 'F-001', cropId: 'corn', seedUnits: 100, dry_run: true });
out.dispatcherPreview = {
  ok: preview.ok, code: preview.code, dryRun: (preview.data as any)?.dryRun,
  stateChanged: (preview.data as any)?.stateChanged,
  previewChanges: (preview.data as any)?.previewChanges,
  liveHashUnchanged: canonicalHash(session.run.state) === before,
  workOrders: session.run.state.workOrders.length,
  liveStateContainsDryRunKey: JSON.stringify(session.run.state).includes('dry_run'),
};
const live = await invokeTool(session, 'plant_field',
  { fieldId: 'F-001', cropId: 'corn', seedUnits: 100 });
out.liveAfterPreview = {
  ok: live.ok, code: live.code, workOrders: session.run.state.workOrders.length,
  liveHashChanged: canonicalHash(session.run.state) !== before,
};
const noSupport = await invokeTool(session, 'get_observation', { dry_run: true });
out.unsupportedDryRun = { ok: noSupport.ok, code: noSupport.code, data: noSupport.data };
const s2 = createSession(await createRun({ seed: '1' }));
const mismatch = await invokeTool(s2, 'pause_work_order', { id: 'WO-1', dry_run: true });
out.schemaMismatchProbe = {
  acceptsDryRun: toolAcceptsDryRun('pause_work_order'), ok: mismatch.ok,
  code: mismatch.code, data: mismatch.data,
};
console.log(JSON.stringify(out, null, 2));
