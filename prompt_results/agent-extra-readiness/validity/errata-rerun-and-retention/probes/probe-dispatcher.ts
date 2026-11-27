/** Fixed-seed --seed 1 dispatcher probe through the public tool surface. */
import { createRun } from '../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../src/farmbench/runner/dispatcher.ts';
import { TOOL_REGISTRY } from '../src/farmbench/tools/registry.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const names = TOOL_REGISTRY.map((t) => t.name);
const policyTools = names.filter((n) =>
  /errata|drift|rerun|replace|publish|release|provenance/i.test(n),
);

const observation = await invokeTool(session, 'get_observation', {});
const before = run.state.clock;
for (let i = 0; i < 4; i += 1) {
  const tool = (session as unknown as { reflectionPhase?: boolean }).reflectionPhase
    ? 'end_day'
    : 'end_phase';
  const res = await invokeTool(session, tool, {});
  if (!res.ok) {
    console.log(JSON.stringify({ error: res.code, phase: i, data: res.data }));
    break;
  }
}
const after = (session.run ?? run).state?.clock ?? run.state.clock;

console.log(
  JSON.stringify(
    {
      seed: '1',
      toolCount: names.length,
      policyTools,
      observationOk: observation.ok,
      observationKeys: observation.ok
        ? Object.keys(observation.data as object).sort()
        : [],
      clockBefore: before,
      clockAfter: after,
    },
    null,
    2,
  ),
);
