/** Seed-1 probe: determinism and settlement of the lock/deadline/dry-run loop. */
import { createRun, stateHash } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

type StepRecord = { step: string; code: string; ok: boolean; hash: string };

async function runSequence(): Promise<{ trace: StepRecord[]; finalHash: string; hashAfterDryRun: string }> {
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  const trace: StepRecord[] = [];
  const record = (step: string, result: { ok: boolean; code: string }) => {
    trace.push({ step, code: result.code, ok: result.ok, hash: stateHash(session.run.state) });
  };

  let hashedAfterDryRun = '';
  const obs = await invokeTool(session, 'get_observation');
  record('observe', obs);

  const dry = await invokeTool(session, 'hire_worker', {
    role: 'field',
    name: 'Settlement Dry',
    dry_run: true,
  });
  hashedAfterDryRun = stateHash(session.run.state);
  record('dry-run-hire', dry);

  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const fail = await invokeTool(session, 'unlay_machine', { machineId: 'M-MISSING' });
    record(`fail-${attempt}`, fail);
  }

  const lockedObs = await invokeTool(session, 'get_observation');
  record('observe-locked', lockedObs);

  const endPhase = await invokeTool(session, 'end_phase');
  record('end-phase', endPhase);

  const retryAfterClear = await invokeTool(session, 'unlay_machine', { machineId: 'M-MISSING' });
  record('retry-after-clear', retryAfterClear);

  const hire = await invokeTool(session, 'hire_worker', { role: 'field', name: 'Settlement Hire' });
  record('real-hire', hire);

  return { trace, finalHash: stateHash(session.run.state), hashAfterDryRun: hashedAfterDryRun };
}

const first = await runSequence();
const second = await runSequence();

const report = {
  seed: '1',
  first,
  second,
  deterministic: first.finalHash === second.finalHash,
  firstTraceMatchesSecond: JSON.stringify(first.trace) === JSON.stringify(second.trace),
  dryRunNeverMutated: first.hashAfterDryRun === first.trace[0]?.hash,
  lockDidNotMutateState: first.trace[3]?.hash === first.trace[4]?.hash,
};

console.log(JSON.stringify(report, null, 2));
