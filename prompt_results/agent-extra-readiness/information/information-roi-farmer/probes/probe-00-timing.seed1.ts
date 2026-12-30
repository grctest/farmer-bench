import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);

for (let i = 0; i < 30; i++) {
  const before = { ...session.run.state.clock };
  const t = Date.now();
  const tool = session.reflectionPhase ? 'end_day' : 'end_phase';
  const r: any = await invokeTool(session, tool);
  const after = session.run.state.clock;
  const ms = Date.now() - t;
  console.log(`${i} ${tool} ${before.day}/${before.phase} -> ${after.day}/${after.phase} ms=${ms} code=${r.code}`);
  if (ms < 1000 && i > 0) {
    // keep going
  }
}
