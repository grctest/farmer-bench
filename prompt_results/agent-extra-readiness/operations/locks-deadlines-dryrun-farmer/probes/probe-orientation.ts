/**
 * Locks/deadlines/dry-run farmer — probe A: orientation and deadline projection.
 *   export PATH="/workspace/.tools:$PATH"
 *   export FARMBENCH_DATA_DIR=/tmp/opencode/probe-operations-10
 *   bun agent-extra-readiness/operations/locks-deadlines-dryrun-farmer/probes/probe-orientation.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { buildObservation } from '../../../../src/farmbench/engine/observe.ts';
import { TOOL_REGISTRY, toolAcceptsDryRun } from '../../../../src/farmbench/tools/registry.ts';

const out: Record<string, unknown> = { seed: '1' };
const run = await createRun({ seed: '1' });
const session = createSession(run);
const res = await invokeTool(session, 'get_observation', {});
const obs = res.ok ? (res.data as Record<string, any>) : {};
out.obsOk = res.ok;
out.obsKeys = Object.keys(obs);
out.deadlines = (obs.deadlines ?? []).slice(0, 12);
out.deadlineCount = (obs.deadlines ?? []).length;
out.deadlineKinds = [...new Set((obs.deadlines ?? []).map((d: any) => d.kind))];
out.lockFieldsInObservation = Object.keys(obs).filter((k) => /lock|strike|failure/i.test(k));
out.roundsUsed = res.roundsUsed;
out.phase = res.phase;
const direct = buildObservation(run.state, { seed: '1' });
out.directDeadlineCount = direct.deadlines.length;
out.directDeadlineKinds = [...new Set(direct.deadlines.map((d) => d.kind))];
out.acceptsDryRunCount = TOOL_REGISTRY.filter((t) => toolAcceptsDryRun(t.name)).length;
out.totalTools = TOOL_REGISTRY.length;
console.log(JSON.stringify(out, null, 2));
