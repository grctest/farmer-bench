import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeToolCore } from '../../../../src/farmbench/runner/dispatcher.ts';
const s = createSession(await createRun({ seed: '1' }));
for (let i = 0; i < 8; i++) {
  const r = invokeToolCore(s, 'end_day', {}, undefined, false);
  console.log(i, r.ok, r.code, s.run.state.clock.day, s.run.state.clock.phase, s.run.state.clock.ticks);
}
