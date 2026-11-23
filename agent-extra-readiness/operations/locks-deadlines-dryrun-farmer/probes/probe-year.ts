import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { canonicalHash } from '../../../../src/farmbench/core/canonical.ts';

const out: Record<string, unknown> = { seed: '1' };
const run = await createRun({ seed: '1' });
const session = createSession(run);
const samples: any[] = [];
let observations = 0;
let withDeadlines = 0;
let withLockField = 0;
const deadlineKinds = new Set<string>();

for (let i = 0; i < 1460; i += 1) {
  const name = session.reflectionPhase ? 'end_day' : 'end_phase';
  const advance = await invokeTool(session, name, {});
  if (!advance.ok) {
    out.advanceFailure = { i, code: advance.code };
    break;
  }
  if ([0, 1, 2, 3, 100, 343, 500, 1000, 1458, 1459].includes(i)) {
    const obsRes = await invokeTool(session, 'get_observation', {});
    const obs = obsRes.ok ? (obsRes.data as any) : {};
    observations += 1;
    if ((obs.deadlines ?? []).length > 0) withDeadlines += 1;
    if (Object.keys(obs).some((k) => /lock|strike|failure/i.test(k))) withLockField += 1;
    for (const d of obs.deadlines ?? []) deadlineKinds.add(d.kind);
    samples.push({
      i,
      tick: session.run.state.clock.ticks,
      day: session.run.state.clock.day,
      phase: session.run.state.clock.phase,
      reflection: session.reflectionPhase,
      obsOk: obsRes.ok,
      obsCode: obsRes.ok ? 'OK' : obsRes.code,
      deadlineCount: (obs.deadlines ?? []).length,
      dec10: (obs.deadlines ?? []).find((d: any) => d.id === 'insurance:rma:dec10_cutoff') ?? null,
      firstDeadline: (obs.deadlines ?? [])[0] ?? null,
      lockFieldCount: Object.keys(obs).filter((k) => /lock|strike|failure/i.test(k)).length,
    });
  }
}

out.finalClock = session.run.state.clock;
out.summary = {
  observations,
  withDeadlines,
  withLockField,
  deadlineKinds: [...deadlineKinds],
  finalStateHash: canonicalHash(session.run.state),
};
out.samples = samples;
console.log(JSON.stringify(out, null, 2));
